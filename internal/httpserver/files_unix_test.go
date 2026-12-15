//go:build unix

package httpserver_test

import (
	"net/http"
	"path/filepath"
	"syscall"
	"testing"
	"time"
)

func TestFilesRefuseAFifoWithoutBlocking(t *testing.T) {
	h, dir := openAtProjectRoot(t)
	fifo := filepath.Join(dir, "backlog", "ABC-0001", "pipe.md")
	if err := syscall.Mkfifo(fifo, 0o644); err != nil {
		t.Skipf("fifo unavailable: %v", err)
	}
	done := make(chan int, 1)
	go func() { done <- get(h, "/files/backlog/ABC-0001/pipe.md").Code }()
	select {
	case code := <-done:
		if code != http.StatusNotFound {
			t.Errorf("fifo: %d", code)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("the request for a fifo blocked")
	}
}
