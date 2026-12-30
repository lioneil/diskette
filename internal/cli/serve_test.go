package cli

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"syscall"
	"testing"
	"time"
)

func TestServeAnswersUntilInterrupted(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}

	taken, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer taken.Close()
	port := fmt.Sprint(taken.Addr().(*net.TCPAddr).Port)
	if code, _, stderr := run(t, "serve", "--port", port); code != 2 || !strings.Contains(stderr, "hint: run diskette serve --port N with a free port") {
		t.Errorf("port in use: %d %q", code, stderr)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) { return ctx, cancel }
	t.Cleanup(func() { serveContext = original })
	out, in := io.Pipe()
	done := make(chan int, 1)
	go func() { done <- Execute([]string{"serve", "--port", "0"}, strings.NewReader(""), in, io.Discard) }()
	line, err := bufio.NewReader(out).ReadString('\n')
	if err != nil || !strings.HasPrefix(line, "serving Shop at http://localhost:") {
		t.Fatalf("printed %q %v", line, err)
	}
	_, url, _ := strings.Cut(strings.TrimSpace(line), " at ")
	resp, err := http.Get(url + "/api/v1/meta")
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Errorf("meta: %d", resp.StatusCode)
	}
	cancel()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("serve did not stop")
	}
}

// serveHost starts serve for host with args, returns the line it printed and what it wrote to stderr, and stops it
// again. A host of 0.0.0.0 is also reached on loopback.
func serveHost(t *testing.T, host string, args ...string) (line string, stderr *bytes.Buffer) {
	t.Helper()
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) { return ctx, cancel }
	t.Cleanup(func() { serveContext = original })
	out, in := io.Pipe()
	stderr = &bytes.Buffer{}
	done := make(chan int, 1)
	go func() {
		code := Execute(args, strings.NewReader(""), in, stderr)
		in.Close()
		done <- code
	}()
	line, err := bufio.NewReader(out).ReadString('\n')
	if err != nil {
		t.Fatalf("printed %q %v, stderr %q", line, err, stderr)
	}
	if host == "0.0.0.0" {
		// No kept-alive connection, so the shutdown has nothing to wait for.
		client := &http.Client{Transport: &http.Transport{DisableKeepAlives: true}}
		resp, err := client.Get("http://127.0.0.1:" + line[strings.LastIndex(line, ":")+1:len(line)-1] + "/api/v1/meta")
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			t.Errorf("meta on loopback: %d", resp.StatusCode)
		}
	}
	cancel()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("serve did not stop")
	}
	return line, stderr
}

func TestServeHostLoopbackPrintsNoWarning(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	line, stderr := serveHost(t, "127.0.0.1", "serve", "--host", "127.0.0.1", "--port", "0")
	if !strings.HasPrefix(line, "serving Shop at http://localhost:") || stderr.Len() != 0 {
		t.Errorf("printed %q, stderr %q", line, stderr)
	}
}

func TestServeHostBeyondLoopbackWarns(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	start := time.Now()
	line, stderr := serveHost(t, "0.0.0.0", "serve", "--host", "0.0.0.0", "--port", "0")
	if took := time.Since(start); took > 3*time.Second {
		t.Errorf("serve took %s to start and stop", took)
	}
	if !strings.HasPrefix(line, "serving Shop at http://"+lanAddress()+":") || strings.Contains(line, "127.0.0.1") {
		t.Errorf("printed %q", line)
	}
	if !strings.Contains(stderr.String(), "warning: the board has no login, and anyone on your network can read every ticket") {
		t.Errorf("stderr %q", stderr)
	}
}

func TestServeRefusesAnUnusableHost(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	// A name that is neither an address, localhost nor this machine's hostname is refused without a DNS lookup.
	if code, _, stderr := run(t, "serve", "--host", "not-an-address", "--port", "0"); code != 2 || !strings.Contains(stderr, "hint: run diskette serve --host with an address this machine has") {
		t.Errorf("%d %q", code, stderr)
	}
}

func TestServeRefusesAPortOutsideTheRange(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	for _, port := range []string{"70000", "-1", "65536"} {
		code, _, stderr := run(t, "serve", "--port="+port)
		if code != 2 || !strings.Contains(stderr, "hint: run diskette serve --port N with a port from 0 to 65535") || strings.Contains(stderr, "--host") {
			t.Errorf("port %s: %d %q", port, code, stderr)
		}
	}
}

func TestServeHTTPListensOnEveryInterface(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	line, stderr := serveHost(t, "0.0.0.0", "serve", "--http", "--port", "0")
	if !strings.HasPrefix(line, "serving Shop at http://"+lanAddress()+":") {
		t.Errorf("printed %q", line)
	}
	if !strings.Contains(stderr.String(), "warning: the board has no login") {
		t.Errorf("stderr %q", stderr)
	}
}

func TestServeRefusesHTTPWithHost(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, stderr := run(t, "serve", "--http", "--host", "127.0.0.1", "--port", "0"); code != 2 || !strings.Contains(stderr, "hint: run diskette serve --http or diskette serve --host H") {
		t.Errorf("%d %q", code, stderr)
	}
}

// openWith makes serve's browser launch record the address it opens and return err.
func openWith(t *testing.T, err error) *string {
	t.Helper()
	opened := new(string)
	original := openBrowser
	openBrowser = func(url string) error {
		*opened = url
		return err
	}
	t.Cleanup(func() { openBrowser = original })
	return opened
}

func TestServeOpenOpensTheBrowserAtTheAddress(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	opened := openWith(t, nil)
	line, stderr := serveHost(t, "127.0.0.1", "serve", "--open", "--port", "0")
	if _, url, _ := strings.Cut(strings.TrimSpace(line), " at "); *opened != url || stderr.Len() != 0 {
		t.Errorf("opened %q for %q, stderr %q", *opened, line, stderr)
	}
}

func TestServeKeepsServingWhenTheBrowserDoesNotOpen(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	openWith(t, errors.New("no browser"))
	_, stderr := serveHost(t, "127.0.0.1", "serve", "--open", "--port", "0")
	if !strings.Contains(stderr.String(), "warning: could not open a browser: no browser") {
		t.Errorf("stderr %q", stderr)
	}
}

func TestServeAllowWritesWarnsThatDevicesCanEdit(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, args := range [][]string{{"init", "--key", "ABC", "--name", "Shop"}, {"team", "add", "ada", "--name", "Ada Lovelace"}, {"whoami", "ada"}} {
		if code, _, stderr := run(t, args...); code != 0 {
			t.Fatalf("%v: %s", args, stderr)
		}
	}
	const edits = "warning: devices on your network can edit tickets as ada"
	_, stderr := serveHost(t, "0.0.0.0", "serve", "--host", "0.0.0.0", "--allow-writes", "--port", "0")
	if !strings.Contains(stderr.String(), "warning: the board has no login") || !strings.Contains(stderr.String(), edits) {
		t.Errorf("--host with --allow-writes: stderr %q", stderr)
	}
	_, stderr = serveHost(t, "0.0.0.0", "serve", "--http", "--port", "0")
	if !strings.Contains(stderr.String(), edits) {
		t.Errorf("--http: stderr %q", stderr)
	}
	_, stderr = serveHost(t, "0.0.0.0", "serve", "--host", "0.0.0.0", "--port", "0")
	if strings.Contains(stderr.String(), "can edit tickets") {
		t.Errorf("--host alone: stderr %q", stderr)
	}
	_, stderr = serveHost(t, "127.0.0.1", "serve", "--allow-writes", "--port", "0")
	if stderr.Len() != 0 {
		t.Errorf("loopback with --allow-writes: stderr %q", stderr)
	}
}

func TestServeWarningsKeepTheirOrderWhenPiped(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, args := range [][]string{{"init", "--key", "ABC", "--name", "Shop"}, {"team", "add", "ada", "--name", "Ada Lovelace"}, {"whoami", "ada"}} {
		if code, _, stderr := run(t, args...); code != 0 {
			t.Fatalf("%v: %s", args, stderr)
		}
	}
	openWith(t, errors.New("no browser"))
	line, stderr := serveHost(t, "0.0.0.0", "serve", "--http", "--open", "--port", "0")
	want := "warning: " + openWarning + "\n" +
		"warning: devices on your network can edit tickets as ada, and edit and delete wiki pages\n" +
		"warning: could not open a browser: no browser\n"
	if stderr.String() != want || !strings.HasPrefix(line, "serving Shop at http://") {
		t.Errorf("line %q\nstderr %q\nwant   %q", line, stderr, want)
	}
}

// holdPorts holds count consecutive loopback ports, sets defaultPort to the first and portTries to tries, and returns
// the first. The free ports after them are free to serve only: they are held too, and serve gets the listener of the one
// it asks for, so no other process can take it first. The ports are released and the variables restored when the test
// ends.
func holdPorts(t *testing.T, count, tries, free int) int {
	t.Helper()
	for attempt := 0; attempt < 50; attempt++ {
		first, err := net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			t.Fatal(err)
		}
		held := []net.Listener{first}
		port := first.Addr().(*net.TCPAddr).Port
		ok := true
		for i := 1; i < count+free && ok; i++ {
			ln, err := net.Listen("tcp", net.JoinHostPort("127.0.0.1", fmt.Sprint(port+i)))
			if err != nil {
				ok = false
				break
			}
			held = append(held, ln)
		}
		if !ok {
			for _, ln := range held {
				ln.Close()
			}
			continue
		}
		for _, ln := range held {
			t.Cleanup(func() { ln.Close() })
		}
		reserved := map[string]net.Listener{}
		for _, ln := range held[count:] {
			reserved[ln.Addr().String()] = ln
		}
		originalListen := listen
		listen = func(network, address string) (net.Listener, error) {
			if ln, ok := reserved[address]; ok {
				delete(reserved, address)
				return ln, nil
			}
			return originalListen(network, address)
		}
		t.Cleanup(func() { listen = originalListen })
		originalPort, originalTries := defaultPort, portTries
		defaultPort, portTries = port, tries
		t.Cleanup(func() { defaultPort, portTries = originalPort, originalTries })
		return port
	}
	t.Fatal("no run of free ports")
	return 0
}

// stopServeAtOnce replaces serveContext with a cancelled context, so a serve that starts returns at once.
func stopServeAtOnce(t *testing.T) {
	t.Helper()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) {
		ctx, cancel := context.WithCancel(context.Background())
		cancel()
		return ctx, cancel
	}
	t.Cleanup(func() { serveContext = original })
}

func TestServeRollsPastATakenDefaultPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	port := holdPorts(t, 2, 5, 1)

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) { return ctx, cancel }
	t.Cleanup(func() { serveContext = original })
	out, in := io.Pipe()
	done := make(chan int, 1)
	go func() {
		code := Execute([]string{"serve"}, strings.NewReader(""), in, io.Discard)
		in.Close()
		done <- code
	}()
	reader := bufio.NewReader(out)
	first, err := reader.ReadString('\n')
	var taken int
	if err != nil {
		t.Fatal(err)
	}
	if _, scanErr := fmt.Sscanf(first, "serving Shop at http://localhost:%d\n", &taken); scanErr != nil {
		t.Fatalf("first line %q: %v", first, scanErr)
	}
	if taken < port+2 || taken > defaultPort+portTries-1 {
		t.Fatalf("board took port %d, want %d to %d", taken, port+2, defaultPort+portTries-1)
	}
	second, err := reader.ReadString('\n')
	notice := fmt.Sprintf("port %d is in use, so the board took port %d", port, taken)
	if err != nil || !strings.Contains(second, notice) {
		t.Fatalf("second line %q %v, want it to contain %q", second, err, notice)
	}
	client := &http.Client{Transport: &http.Transport{DisableKeepAlives: true}}
	resp, err := client.Get(fmt.Sprintf("http://localhost:%d/api/v1/meta", taken))
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Errorf("meta: %d", resp.StatusCode)
	}
	cancel()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("serve did not stop")
	}
}

func TestServeFailsWhenEveryPortIsTaken(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	port := holdPorts(t, 3, 3, 0)
	code, _, stderr := run(t, "serve")
	hint := fmt.Sprintf("hint: run diskette serve --port N with a free port, as %d to %d are in use", port, port+2)
	named := fmt.Sprintf("listen tcp 127.0.0.1:%d: bind: %s", port, addrInUse())
	if code != 2 || !strings.Contains(stderr, named) || !strings.Contains(stderr, hint) {
		t.Errorf("every port taken: %d %q, want %q and hint %q", code, stderr, named, hint)
	}
}

func TestServeHelpNamesNoDefaultPort(t *testing.T) {
	code, stdout, stderr := run(t, "serve", "--help")
	if code != 0 {
		t.Fatalf("serve --help: %d %q", code, stderr)
	}
	for _, line := range strings.Split(stdout, "\n") {
		if !strings.HasPrefix(strings.TrimSpace(line), "--port") {
			continue
		}
		if !strings.Contains(line, "serve.port from .diskette/config.yml") || strings.Contains(line, "(default") {
			t.Errorf("port flag line %q, want the config key named and no default", line)
		}
		return
	}
	t.Errorf("no --port line in %q", stdout)
}

func TestServeExplicitPortDoesNotRoll(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	port := holdPorts(t, 1, 5, 1)
	code, _, stderr := run(t, "serve", "--port", fmt.Sprint(port))
	if code != 2 || !strings.Contains(stderr, "hint: run diskette serve --port N with a free port") || strings.Contains(stderr, "are in use") {
		t.Errorf("explicit port in use: %d %q", code, stderr)
	}
}

func TestServeOpenUsesTheRolledPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	port := holdPorts(t, 1, 5, 1)
	opened := openWith(t, nil)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) { return ctx, cancel }
	t.Cleanup(func() { serveContext = original })
	out, in := io.Pipe()
	done := make(chan int, 1)
	go func() {
		code := Execute([]string{"serve", "--open"}, strings.NewReader(""), in, io.Discard)
		in.Close()
		done <- code
	}()
	first, err := bufio.NewReader(out).ReadString('\n')
	if err != nil {
		t.Fatal(err)
	}
	var taken int
	if _, scanErr := fmt.Sscanf(first, "serving Shop at http://localhost:%d\n", &taken); scanErr != nil {
		t.Fatalf("first line %q: %v", first, scanErr)
	}
	if taken < port+1 || taken > defaultPort+portTries-1 {
		t.Errorf("board took port %d, want %d to %d", taken, port+1, defaultPort+portTries-1)
	}
	go io.Copy(io.Discard, out)
	cancel()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("serve did not stop")
	}
	if want := fmt.Sprintf("http://localhost:%d", taken); *opened != want {
		t.Errorf("opened %q, want %q", *opened, want)
	}
}

func TestServeDoesNotRollOnOtherErrors(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	holdPorts(t, 1, 5, 1)
	code, _, stderr := run(t, "serve", "--host", "192.0.2.1")
	if code != 2 || !strings.Contains(stderr, "hint: run diskette serve --host with an address this machine has") {
		t.Errorf("host not on this machine: %d %q", code, stderr)
	}
}

func TestAddressInUse(t *testing.T) {
	wrap := func(err error) error {
		return &net.OpError{Op: "listen", Net: "tcp", Err: os.NewSyscallError("bind", err)}
	}
	for name, c := range map[string]struct {
		err  error
		want bool
	}{
		"winsock":     {wrap(syscall.Errno(10048)), true},
		"go constant": {wrap(syscall.EADDRINUSE), true},
		"not on host": {wrap(syscall.EADDRNOTAVAIL), false},
	} {
		if got := addressInUse(c.err); got != c.want {
			t.Errorf("%s: addressInUse(%v) = %v, want %v", name, c.err, got, c.want)
		}
	}
}

func TestListenFromStopsAtAnErrorThatIsNotInUse(t *testing.T) {
	original := listen
	t.Cleanup(func() { listen = original })
	denied := &net.OpError{Op: "listen", Net: "tcp", Err: os.NewSyscallError("bind", syscall.EACCES)}
	var asked []string
	listen = func(network, address string) (net.Listener, error) {
		asked = append(asked, address)
		if len(asked) == 1 {
			return nil, denied
		}
		return nil, errors.New("unexpected retry")
	}
	ln, err := listenFrom("127.0.0.1", 7700, 5)
	if ln != nil || err != denied || len(asked) != 1 {
		t.Errorf("listenFrom = %v, %v after %d calls %v, want %v after 1 call", ln, err, len(asked), asked, denied)
	}
}

// setServePort sets serve.port in the config.yml of the project in the current folder.
func setServePort(t *testing.T, port int) {
	t.Helper()
	file, err := os.OpenFile(filepath.Join(".diskette", "config.yml"), os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		t.Fatal(err)
	}
	defer file.Close()
	if _, err := fmt.Fprintf(file, "serve:\n  port: %d\n", port); err != nil {
		t.Fatal(err)
	}
}

func TestServeListensOnTheConfiguredPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	port := holdPorts(t, 1, 1, 2)
	setServePort(t, port+1)
	code, stdout, stderr := run(t, "serve")
	want := fmt.Sprintf("serving Shop at http://localhost:%d", port+1)
	if code != 0 || strings.SplitN(stdout, "\n", 2)[0] != want {
		t.Errorf("configured port: %d %q %q, want first line %q", code, stdout, stderr, want)
	}
}

func TestServeRollsPastATakenConfiguredPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	port := holdPorts(t, 2, 5, 1)
	setServePort(t, port)
	defaultPort = port + 1

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) { return ctx, cancel }
	t.Cleanup(func() { serveContext = original })
	out, in := io.Pipe()
	done := make(chan int, 1)
	go func() {
		code := Execute([]string{"serve"}, strings.NewReader(""), in, io.Discard)
		in.Close()
		done <- code
	}()
	reader := bufio.NewReader(out)
	first, err := reader.ReadString('\n')
	if err != nil {
		t.Fatal(err)
	}
	var taken int
	if _, scanErr := fmt.Sscanf(first, "serving Shop at http://localhost:%d\n", &taken); scanErr != nil {
		t.Fatalf("first line %q: %v", first, scanErr)
	}
	if taken < port+2 || taken > port+4 {
		t.Fatalf("board took port %d, want %d to %d", taken, port+2, port+4)
	}
	second, err := reader.ReadString('\n')
	notice := fmt.Sprintf("port %d is in use, so the board took port %d", port, taken)
	if err != nil || !strings.Contains(second, notice) {
		t.Fatalf("second line %q %v, want it to contain %q", second, err, notice)
	}
	cancel()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("serve did not stop")
	}
}

func TestServeFailsWhenEveryPortFromTheConfiguredOneIsTaken(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	port := holdPorts(t, 3, 3, 0)
	setServePort(t, port)
	defaultPort = port + 2
	code, _, stderr := run(t, "serve")
	hint := fmt.Sprintf("hint: run diskette serve --port N with a free port, as %d to %d are in use", port, port+2)
	named := fmt.Sprintf("listen tcp 127.0.0.1:%d: bind: %s", port, addrInUse())
	if code != 2 || !strings.Contains(stderr, named) || !strings.Contains(stderr, hint) {
		t.Errorf("every port taken: %d %q, want %q and hint %q", code, stderr, named, hint)
	}
}

func TestServePortFlagBeatsTheConfiguredPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	port := holdPorts(t, 1, 5, 2)
	setServePort(t, port+1)
	code, stdout, stderr := run(t, "serve", "--port", fmt.Sprint(port+2))
	want := fmt.Sprintf("serving Shop at http://localhost:%d", port+2)
	if code != 0 || strings.SplitN(stdout, "\n", 2)[0] != want {
		t.Errorf("flag over key: %d %q %q, want first line %q", code, stdout, stderr, want)
	}
	code, _, stderr = run(t, "serve", "--port", fmt.Sprint(port))
	if code != 2 || !strings.Contains(stderr, "hint: run diskette serve --port N with a free port") || strings.Contains(stderr, "are in use") {
		t.Errorf("flag port in use: %d %q", code, stderr)
	}
}

func TestServeTriesOnlyAConfiguredLastPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	setServePort(t, 65535)
	var asked []string
	original := listen
	listen = func(network, address string) (net.Listener, error) {
		asked = append(asked, address)
		return nil, &net.OpError{Op: "listen", Net: "tcp", Err: os.NewSyscallError("bind", syscall.EADDRINUSE)}
	}
	t.Cleanup(func() { listen = original })
	code, _, stderr := run(t, "serve")
	if code != 2 || !slices.Equal(asked, []string{"127.0.0.1:65535"}) || !strings.Contains(stderr, "hint: run diskette serve --port N with a free port") || strings.Contains(stderr, "are in use") {
		t.Errorf("configured last port: %d asked %v stderr %q", code, asked, stderr)
	}
}

func TestServeStopsRollingAtTheLastPort(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	stopServeAtOnce(t)
	setServePort(t, 65534)
	var asked []string
	original := listen
	listen = func(network, address string) (net.Listener, error) {
		asked = append(asked, address)
		return nil, &net.OpError{Op: "listen", Net: "tcp", Err: os.NewSyscallError("bind", syscall.EADDRINUSE)}
	}
	t.Cleanup(func() { listen = original })
	code, _, stderr := run(t, "serve")
	if code != 2 || !slices.Equal(asked, []string{"127.0.0.1:65534", "127.0.0.1:65535"}) || !strings.Contains(stderr, "as 65534 to 65535 are in use") {
		t.Errorf("last port: %d asked %v stderr %q", code, asked, stderr)
	}
}

// addrInUse is the system's wording for a port that is already bound.
func addrInUse() string {
	if runtime.GOOS == "windows" {
		return syscall.Errno(10048).Error()
	}
	return syscall.EADDRINUSE.Error()
}
