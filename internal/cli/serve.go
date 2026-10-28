package cli

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"net/netip"
	"os"
	"os/signal"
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

func (a *app) serveCmd() *cobra.Command {
	var host string
	var port int
	c := &cobra.Command{
		Use:   "serve",
		Short: "Serve the web board on this machine",
		Long:  "Serves the web board and its JSON API on 127.0.0.1 until interrupted. --port 0 takes a free port. The board has no login: --host 0.0.0.0, :: or a LAN address opens it to your network and prints a warning.",
		Args:  args(0, "serve [--host H] [--port N]"),
		RunE: func(*cobra.Command, []string) error {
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
				if !bound.IP.IsLoopback() {
					fmt.Fprintln(a.stderr, "warning: the board has no login, and anyone on your network can read every ticket")
					srv.AllowHosts(machineHosts(bound.IP)...)
					if name, err := os.Hostname(); err == nil && bound.IP.IsUnspecified() {
						shown = net.JoinHostPort(name, strconv.Itoa(bound.Port))
					}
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
				fmt.Fprintf(a.stdout, "serving %s at http://%s\n", s.Config().Project.Name, shown)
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
	return c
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
