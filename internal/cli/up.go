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
	"github.com/lioneil/diskette/internal/userdb"
)

// upWait is how long up waits for the board to answer, and upPoll how often it looks. A test replaces them.
var upWait = 10 * time.Second
var upPoll = 100 * time.Millisecond

// logPath is the log file of the board of the project in folder: logs/<key>-<id>.log in dir, where id is the first 8
// hex digits of the SHA-256 of the folder.
func logPath(dir, key, folder string) string {
	sum := sha256.Sum256([]byte(folder))
	return filepath.Join(dir, "logs", key+"-"+hex.EncodeToString(sum[:4])+".log")
}

func (a *app) upCmd() *cobra.Command {
	var host string
	var port int
	var network, browse, allowWrites bool
	c := &cobra.Command{
		Use:   "up",
		Short: "Start the board in the background",
		Long:  "Starts the board as diskette serve does, in the background, and returns once it answers, printing its address and the log file the board writes to. With a board already running for this project it prints that board's address and starts no second one. diskette boards lists the running boards and diskette down stops them.",
		Args:  args(0, "up [--host H [--allow-writes] | --http] [--port N] [--open]"),
		RunE: func(c *cobra.Command, _ []string) error {
			host, err := checkServeFlags(c, network, host, port)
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
			dbPath, err := boardsDBPath()
			if err != nil {
				return err
			}
			db, err := userdb.Open(dbPath)
			if err != nil {
				return err
			}
			defer db.Close()
			running, err := liveBoards(db)
			if err != nil {
				return err
			}
			for _, b := range running {
				if b.Folder == folder {
					a.info(name + " is already served at " + b.URL)
					return nil
				}
			}
			exe, err := os.Executable()
			if err != nil {
				return err
			}
			path := logPath(filepath.Dir(dbPath), cfg.Project.Key, folder)
			if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
				return err
			}
			log, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o600)
			if err != nil {
				return err
			}
			defer log.Close()
			argv := []string{"serve"}
			if network {
				argv = append(argv, "--http")
			} else {
				argv = append(argv, "--host", host)
			}
			if c.Flags().Changed("port") {
				argv = append(argv, "--port", strconv.Itoa(port))
			}
			if allowWrites {
				argv = append(argv, "--allow-writes")
			}
			child := exec.Command(exe, argv...)
			child.Dir = folder
			child.Env = append(os.Environ(), "DISKETTE_LOG="+path)
			child.Stdout, child.Stderr = log, log
			detach(child)
			if err := child.Start(); err != nil {
				return fail.New(fail.Validation, "could not start the board: "+err.Error(), "run diskette serve")
			}
			exited := make(chan struct{})
			go func() {
				child.Wait()
				close(exited)
			}()
			board, ok := waitForBoard(db, folder, child.Process.Pid, exited)
			if !ok {
				child.Process.Kill()
				<-exited
				return startFailure(path)
			}
			a.info("serving " + name + " at " + board.URL)
			a.info("log: " + path)
			if browse {
				if err := openBrowser(board.URL); err != nil {
					a.warn("could not open a browser: " + err.Error())
				}
			}
			return nil
		},
	}
	c.Flags().StringVar(&host, "host", "127.0.0.1", "the address to listen on, 0.0.0.0 for every interface")
	c.Flags().IntVar(&port, "port", 0, "the port to listen on, 0 for any free one; without it, serve.port from .diskette/config.yml or 7700, or the next free port up to 19 above it")
	c.Flags().BoolVar(&network, "http", false, "listen on every interface, the same as --host 0.0.0.0")
	c.Flags().BoolVar(&browse, "open", false, "open the board in the default browser")
	c.Flags().BoolVar(&allowWrites, "allow-writes", false, "let other devices on the network change tickets, with --host")
	return c
}

// waitForBoard polls until a live board of folder is held by process pid, which returns it, or until exited closes or
// upWait passes, which returns false.
func waitForBoard(db *userdb.DB, folder string, pid int, exited <-chan struct{}) (userdb.Board, bool) {
	deadline := time.After(upWait)
	tick := time.NewTicker(upPoll)
	defer tick.Stop()
	for {
		if boards, err := liveBoards(db); err == nil {
			for _, b := range boards {
				if b.Folder == folder && b.PID == pid {
					return b, true
				}
			}
		}
		select {
		case <-exited:
			return userdb.Board{}, false
		case <-deadline:
			return userdb.Board{}, false
		case <-tick.C:
		}
	}
}

// startFailure is the error up returns when the board did not start: the last error and hint serve wrote to the log, or
// a pointer to the log when it wrote none.
func startFailure(path string) error {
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
		return fail.New(fail.Validation, "the board did not answer within 10 seconds", "read "+path)
	}
	return fail.New(fail.Validation, message, hint)
}
