package cli

import (
	"bufio"
	"bytes"
	"context"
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
	if err != nil || !strings.HasPrefix(line, "serving Shop at http://127.0.0.1:") {
		t.Fatalf("printed %q %v", line, err)
	}
	_, url, _ := strings.Cut(strings.TrimSpace(line), " at ")
	resp, err := http.Get(url + "/api/meta")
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

// serveHost starts serve with args, returns the line it printed and what it wrote to stderr, and stops it again.
func serveHost(t *testing.T, args ...string) (line string, stderr *bytes.Buffer) {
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
	if args[len(args)-3] == "0.0.0.0" {
		resp, err := http.Get("http://127.0.0.1:" + line[strings.LastIndex(line, ":")+1:len(line)-1] + "/api/meta")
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
	line, stderr := serveHost(t, "serve", "--host", "127.0.0.1", "--port", "0")
	if !strings.HasPrefix(line, "serving Shop at http://127.0.0.1:") || stderr.Len() != 0 {
		t.Errorf("printed %q, stderr %q", line, stderr)
	}
}

func TestServeHostBeyondLoopbackWarns(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	line, stderr := serveHost(t, "serve", "--host", "0.0.0.0", "--port", "0")
	if !strings.HasPrefix(line, "serving Shop at http://") || strings.Contains(line, "127.0.0.1") {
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
	if code, _, stderr := run(t, "serve", "--host", "not-an-address", "--port", "0"); code != 2 || !strings.Contains(stderr, "--host") {
		t.Errorf("%d %q", code, stderr)
	}
}
