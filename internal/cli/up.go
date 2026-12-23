package cli

import (
	"crypto/sha256"
	"encoding/hex"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/userdb"
)

// upWait is how long up waits for the board to answer, and upPoll how often it looks. A test replaces them.
var upWait = 10 * time.Second
var upPoll = 100 * time.Millisecond

// upProbeWait is how long up waits for one answer from the board it started. A new board answers its first requests
// slowly, and giving up on each answer after a listing's 300 ms would leave up waiting for one that never fits.
const upProbeWait = 3 * time.Second

// logPath is the log file of the board of the project in folder: logs/<key>-<id>.log in dir, where id is the first 8
// hex digits of the SHA-256 of the folder.
func logPath(dir, key, folder string) string {
	sum := sha256.Sum256([]byte(folder))
	return filepath.Join(dir, "logs", key+"-"+hex.EncodeToString(sum[:4])+".log")
}

func (a *app) upCmd() *cobra.Command {
	var f serveFlags
	var noTray bool
	c := &cobra.Command{
		Use:     "up",
		Short:   "Start the board in the background",
		Example: examples("diskette up", "diskette up --open", "diskette up --no-tray"),
		Long:    "Starts the board as diskette serve does, in the background, and returns once it answers, printing its address and the log file the board writes to. With a board already running for this project it prints that board's address and starts no second one. diskette boards lists the running boards and diskette down stops them. With --json it prints the board as diskette boards --json does. Once the board answers, up starts diskette tray in the background, unless --no-tray is given, the tray is already running, or this is a Linux session with no display.",
		Args:    args(0, "up [--host H [--allow-writes] | --http] [--port N] [--open] [--no-tray]"),
		RunE: func(c *cobra.Command, _ []string) error {
			host, err := checkServeFlags(c, f.network, f.host, f.port)
			if err != nil {
				return err
			}
			wd, err := os.Getwd()
			if err != nil {
				return err
			}
			cfg, err := config.Find(wd)
			if err != nil {
				return err
			}
			folder, name := cfg.Dir, cfg.Project.Name
			db, dbPath, err := openBoards()
			if err != nil {
				return err
			}
			defer db.Close()
			running, err := liveBoards(db)
			if err != nil {
				return err
			}
			for _, b := range running {
				if sameFolder(b.Folder, folder) {
					return a.alreadyUp(name, b, f.browse)
				}
			}
			o := startOptions{host: host, network: f.network, port: f.port, portSet: c.Flags().Changed("port"), allowWrites: f.allowWrites}
			board, started, err := startBoard(db, dbPath, cfg, o)
			if err != nil {
				return err
			}
			if !started {
				return a.alreadyUp(name, runningBoard{Board: board, Status: "answering"}, f.browse)
			}
			path := logPath(filepath.Dir(dbPath), cfg.Project.Key, folder)
			if a.json {
				if err := a.printJSON(runningBoard{Board: board, Status: "answering"}); err != nil {
					return err
				}
			} else {
				a.info("serving " + name + " at " + board.URL)
				a.info("log: " + path)
			}
			a.openIfAsked(f.browse, board.URL)
			if !noTray {
				a.startTray(dbPath)
			}
			return nil
		},
	}
	f.register(c)
	c.Flags().BoolVar(&noTray, "no-tray", false, "do not start the system tray")
	return c
}

// startTray starts diskette tray in the background, with its log in logs/tray.log beside the board registry at dbPath.
// It starts nothing, and says nothing, when the session has no desktop or a tray already runs. A tray that cannot start
// is a warning, since the board is up.
func (a *app) startTray(dbPath string) {
	if !desktopAvailable() {
		return
	}
	dir := filepath.Dir(dbPath)
	held, got, err := lock.TryAcquire(filepath.Join(dir, "tray.lock"))
	if err != nil {
		a.warn("could not start the tray: " + err.Error())
		return
	}
	if !got {
		return
	}
	// The tray takes the lock itself, so up lets go of it before the tray starts.
	held.Release()
	if err := startTrayProcess(dir); err != nil {
		a.warn("could not start the tray: " + err.Error())
	}
}

// startTrayProcess starts diskette tray in the background from the program this process was started from, with its log
// in logs/tray.log in dir.
func startTrayProcess(dir string) error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	path := filepath.Join(dir, "logs", "tray.log")
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return err
	}
	log, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o600)
	if err != nil {
		return err
	}
	defer log.Close()
	child, err := startDetached(func() *exec.Cmd {
		c := exec.Command(exe, "tray")
		// The tray runs until Quit, so it must not hold the project folder as its working directory.
		c.Dir = dir
		c.Stdout, c.Stderr = log, log
		return c
	})
	if err != nil {
		return err
	}
	child.Process.Release()
	return nil
}

// startOptions are the serve flags a board is started with. host is the address checkServeFlags returned.
type startOptions struct {
	host        string
	network     bool
	port        int
	portSet     bool
	allowWrites bool
}

// startBoard starts the board of the project cfg describes as a detached serve, with its log in the folder of dbPath,
// and waits until it answers. It returns the board and true; or, when another board took the folder between the
// caller's check and serve's own, that board and false; or an error.
func startBoard(db *userdb.DB, dbPath string, cfg *config.Config, o startOptions) (userdb.Board, bool, error) {
	folder, name := cfg.Dir, cfg.Project.Name
	exe, err := selfPath()
	if err != nil {
		return userdb.Board{}, false, fail.New(fail.Internal, "could not find the diskette program: "+err.Error(), "run diskette serve to serve in this terminal")
	}
	path := logPath(filepath.Dir(dbPath), cfg.Project.Key, folder)
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return userdb.Board{}, false, fail.New(fail.Internal, "could not make the log folder: "+err.Error(), "check that "+filepath.Dir(path)+" can be written")
	}
	log, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o600)
	if err != nil {
		return userdb.Board{}, false, fail.New(fail.Internal, "could not open the log file: "+err.Error(), "check that "+path+" can be written")
	}
	defer log.Close()
	argv := []string{"serve"}
	if o.network {
		argv = append(argv, "--http")
	} else {
		argv = append(argv, "--host", o.host)
	}
	if o.portSet {
		argv = append(argv, "--port", strconv.Itoa(o.port))
	}
	if o.allowWrites {
		argv = append(argv, "--allow-writes")
	}
	newChild := func() *exec.Cmd {
		child := exec.Command(exe, argv...)
		child.Dir = folder
		// A shell keeps PWD at the path the user typed, which can run through a symbolic link, and a child that finds
		// its PWD does not name its folder falls back to the resolved path. Setting it makes the child register the
		// same folder up looked for.
		child.Env = append(os.Environ(), "DISKETTE_LOG="+path, "PWD="+folder)
		child.Stdout, child.Stderr = log, log
		return child
	}
	child, err := startDetached(newChild)
	if err != nil {
		return userdb.Board{}, false, fail.New(fail.Internal, "could not start the board: "+err.Error(), "run diskette serve to serve in this terminal")
	}
	exited := make(chan struct{})
	go func() {
		child.Wait()
		close(exited)
	}()
	board, outcome := waitForBoard(db, child.Process.Pid, exited)
	switch outcome {
	case boardUp:
		return board, true, nil
	case boardExited:
		if url, ok := alreadyServedAt(path); ok {
			other := userdb.Board{Name: name, Folder: folder, URL: url}
			if boards, err := db.Boards(); err == nil {
				for _, b := range boards {
					if sameFolder(b.Folder, folder) {
						other = b
					}
				}
			}
			return other, false, nil
		}
		return userdb.Board{}, false, startFailure(path, "the board stopped before it answered")
	default:
		child.Process.Kill()
		<-exited
		return userdb.Board{}, false, startFailure(path, "the board did not answer within "+strconv.Itoa(int(upWait/time.Second))+" seconds")
	}
}

// alreadyUp reports the board that already serves the project, and opens it when asked.
func (a *app) alreadyUp(name string, b runningBoard, browse bool) error {
	if a.json {
		if err := a.printJSON(b); err != nil {
			return err
		}
	} else {
		a.info(name + " is already served at " + b.URL)
	}
	a.openIfAsked(browse, b.URL)
	return nil
}

// openIfAsked opens url in the default browser when browse is set, and warns when it cannot.
func (a *app) openIfAsked(browse bool, url string) {
	if !browse {
		return
	}
	if err := openBrowser(url); err != nil {
		a.warn("could not open a browser: " + err.Error())
	}
}

// outcome is how waitForBoard ended.
type outcome int

const (
	boardUp outcome = iota
	boardExited
	boardTimedOut
)

// waitForBoard polls until the process pid has recorded a board and that board answers, which returns it, or until the
// process exits or upWait passes. A board that answers slowly only delays the return.
func waitForBoard(db *userdb.DB, pid int, exited <-chan struct{}) (userdb.Board, outcome) {
	deadline := time.After(upWait)
	tick := time.NewTicker(upPoll)
	defer tick.Stop()
	for {
		if boards, err := db.Boards(); err == nil {
			for _, b := range boards {
				if b.PID == pid && probeWithin(b, upProbeWait) == answering {
					return b, boardUp
				}
			}
		}
		select {
		case <-exited:
			return userdb.Board{}, boardExited
		case <-deadline:
			return userdb.Board{}, boardTimedOut
		case <-tick.C:
		}
	}
}

// alreadyServedAt is the address in the log line "<name> is already served at <url>" that serve writes when another
// board took the folder between up's check and serve's own, and whether the log has such a line.
func alreadyServedAt(path string) (string, bool) {
	data, _ := os.ReadFile(path)
	for _, line := range strings.Split(string(data), "\n") {
		if _, url, ok := strings.Cut(strings.TrimSpace(line), " is already served at "); ok {
			return url, true
		}
	}
	return "", false
}

// startFailure is the error up returns when the board did not start: the last error and hint serve wrote to the log, or
// reason with a pointer to the log when it wrote none. A hint that tells the user to run diskette serve names diskette
// up instead, since up is what they ran.
func startFailure(path, reason string) error {
	data, _ := os.ReadFile(path)
	message, hint := "", ""
	for _, line := range strings.Split(string(data), "\n") {
		line = strings.TrimSpace(line)
		if text, ok := strings.CutPrefix(line, "error: "); ok {
			message, hint = text, ""
		} else if text, ok := strings.CutPrefix(line, "hint: "); ok && message != "" {
			hint = text
		}
	}
	if message == "" {
		return fail.New(fail.Validation, reason, "read "+path)
	}
	if rest, ok := strings.CutPrefix(hint, "run diskette serve"); ok {
		hint = "run diskette up" + rest
	}
	return fail.New(fail.Validation, message, hint)
}
