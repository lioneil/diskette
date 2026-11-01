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
	"strings"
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
	if took := time.Since(start); took > 900*time.Millisecond {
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
		"warning: devices on your network can edit tickets as ada\n" +
		"warning: could not open a browser: no browser\n"
	if stderr.String() != want || !strings.HasPrefix(line, "serving Shop at http://") {
		t.Errorf("line %q\nstderr %q\nwant   %q", line, stderr, want)
	}
}
