package cli

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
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
	"github.com/lioneil/diskette/internal/userdb"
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

// defaultPort is where serve starts without --port or a serve.port in config.yml, and portTries how many ports from it
// serve tries while each is in use. Tests replace them.
var defaultPort = 7700
var portTries = 20

// serveFlags are the flags diskette serve and diskette up share.
type serveFlags struct {
	host                         string
	port                         int
	network, browse, allowWrites bool
}

// register adds the flags to c, so both commands document and default them the same way.
func (f *serveFlags) register(c *cobra.Command) {
	c.Flags().StringVar(&f.host, "host", "127.0.0.1", "the address to listen on, 0.0.0.0 for every interface")
	c.Flags().IntVar(&f.port, "port", 0, "the port to listen on, 0 for any free one; without it, serve.port from .diskette/config.yml or 7700, or the next free port up to 19 above it")
	c.Flags().BoolVar(&f.network, "http", false, "listen on every interface, the same as --host 0.0.0.0")
	c.Flags().BoolVar(&f.browse, "open", false, "open the board in the default browser")
	c.Flags().BoolVar(&f.allowWrites, "allow-writes", false, "let other devices on the network change tickets and wiki pages, with --host")
}

func (a *app) serveCmd() *cobra.Command {
	var f serveFlags
	c := &cobra.Command{
		Use:     "serve",
		Short:   "Serve the web board on this machine",
		Example: examples("diskette serve", "diskette serve --open", "diskette serve --port 8080"),
		Long:    "Serves the web board and its JSON API on 127.0.0.1 until interrupted. --port 0 takes a free port. Without --port it listens on serve.port from .diskette/config.yml, else 7700, or on the next free port up to 19 above it when that port is taken. The board has no login: --host 0.0.0.0, :: or a LAN address opens it to your network and prints a warning, and --http is short for --host 0.0.0.0. Only this machine can change tickets and wiki pages unless --http is given, or --host with --allow-writes. Then other devices change tickets as this clone's handle, and create, edit and delete wiki pages. --open opens the board in the default browser. /mcp serves the MCP tools over HTTP to an agent that sends a token from diskette mcp token.",
		Args:    args(0, "serve [--host H [--allow-writes] | --http] [--port N] [--open]"),
		RunE: func(c *cobra.Command, _ []string) error {
			host, err := checkServeFlags(c, f.network, f.host, f.port)
			if err != nil {
				return err
			}
			port, network, browse, allowWrites := f.port, f.network, f.browse, f.allowWrites
			return a.with(func(s *domain.Service) error {
				assets, err := fs.Sub(web.Dist, "dist")
				if err != nil {
					return err
				}
				folder, name := s.Config().Dir, s.Config().Project.Name
				var registry *userdb.DB
				if path, err := boardsDBPath(); err != nil {
					a.warn("could not open the list of running boards: " + err.Error())
				} else if registry, err = userdb.Open(path); err != nil {
					a.warn("could not open the list of running boards: " + err.Error())
					registry = nil
				}
				if registry != nil {
					defer registry.Close()
					if running, err := liveBoards(registry); err == nil {
						for _, b := range running {
							if sameFolder(b.Folder, folder) {
								a.info(name + " is already served at " + b.URL)
								if browse {
									if err := openBrowser(b.URL); err != nil {
										a.warn("could not open a browser: " + err.Error())
									}
								}
								return nil
							}
						}
					}
				}
				start, tries := defaultPort, portTries
				if p := s.Config().Serve.Port; p != nil {
					start = *p
				}
				tries = min(tries, 65536-start)
				if c.Flags().Changed("port") {
					start, tries = port, 1
				}
				ln, err := listenFrom(host, start, tries)
				if addressInUse(err) {
					hint := "run diskette serve --port N with a free port"
					if tries > 1 {
						hint = fmt.Sprintf("run diskette serve --port N with a free port, as %d to %d are in use", start, start+tries-1)
					}
					return fail.New(fail.Validation, err.Error(), hint)
				}
				if err != nil {
					return fail.New(fail.Validation, err.Error(), "run diskette serve --host with an address this machine has")
				}
				bound := ln.Addr().(*net.TCPAddr)
				shown := bound.String()
				srv := httpserver.New(s, assets)
				srv.SetVersion(Version)
				if registry != nil {
					srv.SetNewerVersion(func() string { return newerRelease(registry) })
				}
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
				// Announce before the goroutines start, so nothing else prints while the announcement runs. The listener is
				// bound already, so a browser that connects early waits in its backlog until the server runs.
				var warnings []string
				if open {
					warnings = append(warnings, openWarning)
				}
				if edits != "" {
					warnings = append(warnings, edits)
				}
				if browse {
					if err := openBrowser("http://" + shown); err != nil {
						warnings = append(warnings, "could not open a browser: "+err.Error())
					}
				}
				notice := ""
				if tries > 1 && bound.Port != start {
					notice = fmt.Sprintf("port %d is in use, so the board took port %d", start, bound.Port)
				}
				a.announce(s.Config().Project.Name, "http://"+shown, notice, warnings, a.releaseNotice(registry))
				ctx, stop := serveContext()
				secret := rand.Text()
				srv.EnableShutdown(secret, stop)
				if registry != nil {
					err := registry.AddBoard(userdb.Board{
						Folder: folder, Name: name, Key: s.Config().Project.Key, URL: "http://" + shown,
						Host: host, Port: bound.Port, PID: os.Getpid(), Started: time.Now(),
						Log: os.Getenv("DISKETTE_LOG"), Secret: secret, AllowWrites: network || allowWrites,
					})
					if err != nil {
						a.warn("could not record this board in the list of running boards: " + err.Error())
					}
					if err := registry.AddFolder(userdb.Folder{Folder: folder, Name: name, Key: s.Config().Project.Key}); err != nil {
						a.warn("could not record this folder in the list of served folders: " + err.Error())
					}
				}
				watched := make(chan struct{})
				go func() {
					srv.Watch(ctx)
					close(watched)
				}()
				checked := make(chan struct{})
				if registry != nil && !releaseCheckOff() {
					go func() {
						watchReleases(ctx, registry)
						close(checked)
					}()
				} else {
					close(checked)
				}
				// Stopping the watcher and the release check and waiting for them keeps a refresh from running against a closed
				// service, and the check from using a closed list of boards.
				defer func() {
					stop()
					<-watched
					<-checked
					if registry != nil {
						registry.RemoveBoard(folder, os.Getpid())
					}
				}()
				// Request contexts end with ctx, so an open event stream closes at once on shutdown.
				hs := &http.Server{Handler: srv, BaseContext: func(net.Listener) context.Context { return ctx }}
				served := make(chan error, 1)
				go func() { served <- hs.Serve(ln) }()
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
	f.register(c)
	return c
}

// checkServeFlags checks the flags serve and up share and returns the host to listen on: --http and --host cannot be
// combined, the port is from 0 to 65535, and the host is an address, localhost or this machine's name. The messages
// name the command c.
func checkServeFlags(c *cobra.Command, network bool, host string, port int) (string, error) {
	cmd := c.CommandPath()
	if network {
		if c.Flags().Changed("host") {
			return "", fail.New(fail.Validation, "--http and --host cannot be used together", "run "+cmd+" --http or "+cmd+" --host H")
		}
		host = "0.0.0.0"
	}
	if port < 0 || port > 65535 {
		return "", fail.New(fail.Validation, fmt.Sprintf("port %d is out of range", port), "run "+cmd+" --port N with a port from 0 to 65535")
	}
	if !usableHost(host) {
		return "", fail.New(fail.Validation, fmt.Sprintf("host %q is not an address, localhost or this machine's name", host), "run "+cmd+" --host with an address this machine has")
	}
	return host, nil
}

const openWarning = "the board has no login, and anyone on your network can read every ticket and wiki page"

// editWarning is the warning that other devices can change tickets, as the handle this clone acts as, and wiki pages.
// With no handle, the tickets they create have no reporter.
func editWarning(s *domain.Service) string {
	me, err := s.Me()
	if err != nil {
		return "devices on your network can edit tickets and wiki pages, and the tickets they create have no reporter"
	}
	return "devices on your network can edit tickets as " + me.Handle + ", and edit and delete wiki pages"
}

// addressInUse reports whether err says the address is taken. Winsock reports WSAEADDRINUSE (10048), and Go's
// syscall.EADDRINUSE on Windows is a value of Go's own that no socket call returns, so both are matched.
func addressInUse(err error) bool {
	return errors.Is(err, syscall.EADDRINUSE) || errors.Is(err, syscall.Errno(10048))
}

// listen opens a TCP listener. A test replaces it.
var listen = net.Listen

// listenFrom listens on host:port, and while the port is in use and tries is above 1, on the ports after it, up to
// tries ports in all. When every port is in use it returns the first port's error.
func listenFrom(host string, port, tries int) (net.Listener, error) {
	var first error
	for i := 0; i < tries; i++ {
		ln, err := listen("tcp", net.JoinHostPort(host, strconv.Itoa(port+i)))
		if err == nil {
			return ln, nil
		}
		if first == nil {
			first = err
		}
		if !addressInUse(err) {
			return nil, err
		}
	}
	return nil, first
}

// announce draws the logo, then prints the board's address, the notice when the board took another port than the one it
// started from, the warnings and the newer release, if any, then on a terminal how to stop the server.
func (a *app) announce(name, url, notice string, warnings []string, newer string) {
	a.logo()
	a.info("serving " + name + " at " + url)
	if notice != "" {
		a.info(notice)
	}
	for _, w := range warnings {
		a.warn(w)
	}
	if newer != "" {
		a.badge(a.stderr, badgeInfo, newer, "")
	}
	if p := paintFor(a.stdout); p {
		fmt.Fprintf(a.stdout, "  %s%s%s\n\n", p.paint(dim, "Press "), p.paint(yellow, "Ctrl+C"), p.paint(dim, " to stop the server."))
	}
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
