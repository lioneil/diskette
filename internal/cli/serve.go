package cli

import (
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/netip"
	"os"
	"os/exec"
	"os/signal"
	"runtime"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/httpserver"
	"github.com/lioneil/diskette/web"
)

// serveContext is what serve runs until: SIGINT or SIGTERM. A test replaces it to stop serve itself.
var serveContext = func() (context.Context, context.CancelFunc) {
	return signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
}

// openBrowser opens url in the default browser without waiting for it. A test replaces it.
var openBrowser = func(url string) error {
	cmd := exec.Command("xdg-open", url)
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", url)
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	}
	if err := cmd.Start(); err != nil {
		return err
	}
	go cmd.Wait()
	return nil
}

func (a *app) serveCmd() *cobra.Command {
	var host string
	var port int
	var network, browse, allowWrites bool
	c := &cobra.Command{
		Use:   "serve",
		Short: "Serve the web board on this machine",
		Long:  "Serves the web board and its JSON API on 127.0.0.1 until interrupted. --port 0 takes a free port. The board has no login: --host 0.0.0.0, :: or a LAN address opens it to your network and prints a warning, and --http is short for --host 0.0.0.0. Only this machine can change tickets unless --http is given, or --host with --allow-writes, and then other devices change them as this clone's handle. --open opens the board in the default browser. /mcp serves the MCP tools over HTTP to an agent that sends a token from diskette mcp token.",
		Args:  args(0, "serve [--host H [--allow-writes] | --http] [--port N] [--open]"),
		RunE: func(c *cobra.Command, _ []string) error {
			if network {
				if c.Flags().Changed("host") {
					return fail.New(fail.Validation, "--http and --host cannot be used together", "run diskette serve --http or diskette serve --host H")
				}
				host = "0.0.0.0"
			}
			return a.with(func(s *domain.Service) error {
				assets, err := fs.Sub(web.Dist, "dist")
				if err != nil {
					return err
				}
				if port < 0 || port > 65535 {
					return fail.New(fail.Validation, fmt.Sprintf("port %d is out of range", port), "run diskette serve --port N with a port from 0 to 65535")
				}
				if !usableHost(host) {
					return fail.New(fail.Validation, fmt.Sprintf("host %q is not an address, localhost or this machine's name", host), "run diskette serve --host with an address this machine has")
				}
				ln, err := net.Listen("tcp", net.JoinHostPort(host, strconv.Itoa(port)))
				if errors.Is(err, syscall.EADDRINUSE) {
					return fail.New(fail.Validation, err.Error(), "run diskette serve --port N with a free port")
				}
				if err != nil {
					return fail.New(fail.Validation, err.Error(), "run diskette serve --host with an address this machine has")
				}
				bound := ln.Addr().(*net.TCPAddr)
				shown := bound.String()
				srv := httpserver.New(s, assets)
				srv.EnableMCP(tokenLookup(s.Config().Dir, a.stderr))
				open := !bound.IP.IsLoopback()
				edits := ""
				if open && (network || allowWrites) {
					srv.AllowWrites()
					edits = editWarning(s)
				}
				if open {
					srv.AllowHosts(machineHosts(bound.IP)...)
					if bound.IP.IsUnspecified() {
						shown = net.JoinHostPort(lanAddress(), strconv.Itoa(bound.Port))
					}
				} else {
					shown = net.JoinHostPort("localhost", strconv.Itoa(bound.Port))
				}
				ctx, stop := serveContext()
				watched := make(chan struct{})
				go func() {
					srv.Watch(ctx)
					close(watched)
				}()
				// Stopping the watcher and waiting for it keeps a refresh from running against a closed service.
				defer func() {
					stop()
					<-watched
				}()
				// Request contexts end with ctx, so an open event stream closes at once on shutdown.
				hs := &http.Server{Handler: srv, BaseContext: func(net.Listener) context.Context { return ctx }}
				served := make(chan error, 1)
				go func() { served <- hs.Serve(ln) }()
				announce(a.stdout, a.stderr, s.Config().Project.Name, "http://"+shown, open, edits)
				if browse {
					if err := openBrowser("http://" + shown); err != nil {
						if color, _ := terminal(a.stderr); color {
							fmt.Fprintf(a.stderr, "  %s WARN %s %s\n\n", warnBadge, reset, sentence("could not open a browser: "+err.Error()))
						} else {
							fmt.Fprintln(a.stderr, "warning: could not open a browser: "+err.Error())
						}
					}
				}
				select {
				case err := <-served:
					return err
				case <-ctx.Done():
				}
				// Open requests get a second to finish.
				timeout, cancel := context.WithTimeout(context.Background(), time.Second)
				defer cancel()
				if err := hs.Shutdown(timeout); err != nil {
					hs.Close()
				}
				return nil
			})
		},
	}
	c.Flags().StringVar(&host, "host", "127.0.0.1", "the address to listen on, 0.0.0.0 for every interface")
	c.Flags().IntVar(&port, "port", 7700, "the port to listen on, 0 for any free one")
	c.Flags().BoolVar(&network, "http", false, "listen on every interface, the same as --host 0.0.0.0")
	c.Flags().BoolVar(&browse, "open", false, "open the board in the default browser")
	c.Flags().BoolVar(&allowWrites, "allow-writes", false, "let other devices on the network change tickets, with --host")
	return c
}

const (
	infoBadge = "\x1b[97;44;1m"
	warnBadge = "\x1b[30;43;1m"
	yellow    = "\x1b[33m"
)

const openWarning = "the board has no login, and anyone on your network can read every ticket"

// editWarning is the warning that other devices can change tickets, as the handle this clone acts as. With no handle,
// the tickets they create have no reporter.
func editWarning(s *domain.Service) string {
	me, err := s.Me()
	if err != nil {
		return "devices on your network can edit tickets, and the tickets they create have no reporter"
	}
	return "devices on your network can edit tickets as " + me.Handle
}

// announce prints the board's address, and the warnings when it is open to the network and when other devices can
// change tickets, which edits is then set to. A terminal gets badged lines; anything else gets one plain line per
// message, which scripts can read.
func announce(stdout, stderr io.Writer, name, url string, open bool, edits string) {
	var warnings []string
	if open {
		warnings = append(warnings, openWarning)
	}
	if edits != "" {
		warnings = append(warnings, edits)
	}
	if color, _ := terminal(stdout); color {
		fmt.Fprintf(stdout, "\n  %s INFO %s Serving %s at %s%s%s\n", infoBadge, reset, name, bold, url, reset)
		for _, w := range warnings {
			fmt.Fprintf(stderr, "\n  %s WARN %s %s.\n", warnBadge, reset, strings.ToUpper(w[:1])+w[1:])
		}
		fmt.Fprintf(stdout, "\n  %sPress %sCtrl+C%s%s to stop the server.%s\n\n", dim, reset+yellow, reset, dim, reset)
		return
	}
	for _, w := range warnings {
		fmt.Fprintln(stderr, "warning: "+w)
	}
	fmt.Fprintf(stdout, "serving %s at %s\n", name, url)
}

// lanAddress is the address other machines on the network reach this one by: the source address of the route to a
// non-local address, found without sending a packet. Without such a route it is the hostname.
func lanAddress() string {
	if c, err := net.Dial("udp4", "192.0.2.1:9"); err == nil {
		defer c.Close()
		return c.LocalAddr().(*net.UDPAddr).IP.String()
	}
	if name, err := os.Hostname(); err == nil {
		return name
	}
	return "0.0.0.0"
}

// usableHost reports whether host is an IP literal, localhost or this machine's hostname, which need no DNS lookup to
// listen on.
func usableHost(host string) bool {
	if _, err := netip.ParseAddr(host); err == nil || strings.EqualFold(host, "localhost") {
		return true
	}
	name, err := os.Hostname()
	return err == nil && strings.EqualFold(host, name)
}

// machineHosts lists the names and addresses a board bound to bind is reached by: the bind address, this machine's
// hostname and the addresses of its interfaces.
func machineHosts(bind net.IP) []string {
	var hosts []string
	if !bind.IsUnspecified() {
		hosts = append(hosts, bind.String())
	}
	if name, err := os.Hostname(); err == nil {
		hosts = append(hosts, name)
	}
	addrs, _ := net.InterfaceAddrs()
	for _, addr := range addrs {
		if n, ok := addr.(*net.IPNet); ok {
			hosts = append(hosts, n.IP.String())
		}
	}
	return hosts
}
