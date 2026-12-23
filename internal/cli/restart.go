package cli

import (
	"bytes"
	"context"
	"errors"
	"io/fs"
	"os"
	"os/exec"
	"strings"
	"sync"
	"time"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
)

// trialWait is how long hasCommand lets a new program run before it kills it.
const trialWait = 5 * time.Second

// hasCommand reports whether the program at exe runs and has the command name, by asking it for that command's help. The
// exit code alone does not tell: release 0.1.0 prints its general help and exits 0 for a command it does not have, so
// the output has to name the command. A broken or half-copied program fails too.
func hasCommand(exe, name string) bool {
	ctx, cancel := context.WithTimeout(context.Background(), trialWait)
	defer cancel()
	var out bytes.Buffer
	// startDetached opens no console window on Windows, where the tray has none of its own.
	cmd, err := startDetached(func() *exec.Cmd {
		c := exec.CommandContext(ctx, exe, name, "--help")
		c.Stdout, c.Stderr = &out, &out
		return c
	})
	if err != nil {
		return false
	}
	return cmd.Wait() == nil && strings.Contains(out.String(), "diskette "+name)
}

// programFile watches the file a process was started from, to tell when another program has taken its place.
type programFile struct {
	path string
	// start is the file at startup, seen the one replaced last looked at, and refused the one refuse remembered.
	start, seen, refused os.FileInfo
}

// newProgramFile remembers the file at path as the one the process runs.
func newProgramFile(path string) (*programFile, error) {
	info, err := os.Stat(path)
	if err != nil {
		return nil, err
	}
	// On Windows os.Stat keeps only the path, and os.SameFile reads the file's identity on its first call. Without this
	// call that read would come after a replacement, and would name the new file.
	os.SameFile(info, info)
	return &programFile{path: path, start: info}, nil
}

// sameProgram reports whether a and b describe one unchanged file. The mode counts because an install can finish by
// making the file executable, which changes neither its size nor its modification time.
func sameProgram(a, b os.FileInfo) bool {
	return os.SameFile(a, b) && a.Size() == b.Size() && a.ModTime().Equal(b.ModTime()) && a.Mode() == b.Mode()
}

// replaced reports whether the file at the path is another than the one at startup and than the one refused. A missing
// file says false, since a replacement is under way.
func (p *programFile) replaced() bool {
	info, err := os.Stat(p.path)
	if err != nil || sameProgram(info, p.start) || (p.refused != nil && sameProgram(info, p.refused)) {
		return false
	}
	p.seen = info
	return true
}

// refuse makes replaced pass over the file it last looked at, so a file that changed while it was tried is tried again.
func (p *programFile) refuse() { p.refused = p.seen }

// restartBoards stops each background board and starts it again with the program at exe, which holds version, at the same
// address and with the same write access. A board with no log file was started by serve in a terminal, and is left
// alone. A board that cannot be restarted is a warning, since the update itself is done.
func (a *app) restartBoards(exe, version string) {
	// A board creates the registry before it runs, and an update must not create it.
	if path, err := boardsDBPath(); err != nil {
		return
	} else if _, err := os.Stat(path); errors.Is(err, fs.ErrNotExist) {
		return
	}
	unread := func(err error) {
		a.badge(a.stderr, badgeWarn, "could not restart the running boards: "+err.Error(), "run diskette down and diskette up in each project")
	}
	db, dbPath, err := openBoards()
	if err != nil {
		unread(err)
		return
	}
	defer db.Close()
	live, err := liveBoards(db)
	if err != nil {
		unread(err)
		return
	}
	var boards []runningBoard
	for _, b := range live {
		if b.Log != "" {
			boards = append(boards, b)
		}
	}
	if len(boards) == 0 {
		return
	}
	// A release with no up could not start a board again once it is stopped.
	if !hasCommand(exe, "up") {
		a.warn("diskette " + version + " cannot start boards in the background, so the running ones keep diskette " + Version)
		return
	}
	// Each board gets its own wait, so a few slow boards cost one wait in all.
	urls := make([]string, len(boards))
	errs := make([]error, len(boards))
	var wg sync.WaitGroup
	for i, b := range boards {
		wg.Add(1)
		go func() {
			defer wg.Done()
			// The project is read before the board stops, so a board that could not start again keeps running.
			cfg, err := config.Load(b.Folder)
			if err != nil {
				errs[i] = err
				return
			}
			if err := stopBoard(db, b.Board); err != nil {
				errs[i] = err
				return
			}
			started, _, err := startBoard(db, dbPath, cfg, startOptions{host: b.Host, port: b.Port, portSet: true, allowWrites: b.AllowWrites})
			urls[i], errs[i] = started.URL, err
		}()
	}
	wg.Wait()
	for i, b := range boards {
		if errs[i] != nil {
			a.badge(a.stderr, badgeWarn, "could not restart "+b.Name+": "+fail.As(errs[i]).Message, "run diskette up in "+b.Folder)
			continue
		}
		a.info("restarted " + b.Name + " at " + urls[i])
	}
}
