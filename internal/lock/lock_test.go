package lock

import (
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/fail"
)

func TestASecondWriterWaitsThenGivesUp(t *testing.T) {
	dir := t.TempDir()
	was := Timeout
	Timeout = 200 * time.Millisecond
	t.Cleanup(func() { Timeout = was })

	held, err := Acquire(dir)
	if err != nil {
		t.Fatal(err)
	}
	started := time.Now()
	if _, err := Acquire(dir); fail.As(err).Kind != fail.LockBusy {
		t.Fatalf("second acquire: %v", err)
	}
	if waited := time.Since(started); waited < 150*time.Millisecond {
		t.Errorf("gave up after %v, before the timeout", waited)
	}
	if err := held.Release(); err != nil {
		t.Fatal(err)
	}
	again, err := Acquire(dir)
	if err != nil {
		t.Fatalf("after release: %v", err)
	}
	again.Release()
}
