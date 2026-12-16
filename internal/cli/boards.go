package cli

import (
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/userdb"
)

// boardsDBPath is where the registry of running boards is kept. A test replaces it.
var boardsDBPath = userdb.Path

// probeURL is the address this machine reaches b by: loopback for a board bound to loopback or to every IPv4
// interface, [::1] for one bound to every IPv6 interface, and its own host otherwise.
func probeURL(b userdb.Board) string {
	host := b.Host
	if addr, err := netip.ParseAddr(host); err == nil {
		switch {
		case addr.IsUnspecified() && addr.Is6():
			host = "::1"
		case addr.IsUnspecified() || addr.IsLoopback():
			host = "127.0.0.1"
		}
	}
	return "http://" + net.JoinHostPort(host, strconv.Itoa(b.Port))
}

// alive reports whether b still answers: its meta endpoint replies within 300 ms with the folder b was started in, so
// a port that another project's board took after a crash does not count.
func alive(b userdb.Board) bool {
	client := &http.Client{Timeout: 300 * time.Millisecond}
	resp, err := client.Get(probeURL(b) + "/api/v1/meta")
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return false
	}
	var meta struct {
		Dir string `json:"dir"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&meta); err != nil {
		return false
	}
	return filepath.Clean(meta.Dir) == filepath.Clean(b.Folder)
}

// liveBoards probes every recorded board at once, deletes the rows of the ones that do not answer, and returns the rest
// in start order.
func liveBoards(db *userdb.DB) ([]userdb.Board, error) {
	boards, err := db.Boards()
	if err != nil {
		return nil, err
	}
	up := make([]bool, len(boards))
	var wg sync.WaitGroup
	for i, b := range boards {
		wg.Add(1)
		go func() {
			defer wg.Done()
			up[i] = alive(b)
		}()
	}
	wg.Wait()
	var live []userdb.Board
	for i, b := range boards {
		if up[i] {
			live = append(live, b)
			continue
		}
		if err := db.RemoveBoard(b.Folder, b.PID); err != nil {
			return nil, err
		}
	}
	return live, nil
}

// since says how long before now t was, in the largest whole unit.
func since(t, now time.Time) string {
	d := now.Sub(t)
	plural := func(n int, unit string) string {
		if n == 1 {
			return "1 " + unit + " ago"
		}
		return fmt.Sprintf("%d %ss ago", n, unit)
	}
	switch {
	case d < time.Minute:
		return "just now"
	case d < time.Hour:
		return plural(int(d/time.Minute), "minute")
	case d < 24*time.Hour:
		return plural(int(d/time.Hour), "hour")
	default:
		return plural(int(d/(24*time.Hour)), "day")
	}
}

func (a *app) boardsCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "boards",
		Short: "List the boards running on this machine",
		Long:  "Lists the boards started by diskette serve or diskette up, from any folder. A board that no longer answers is dropped from the list.",
		Args:  args(0, "boards"),
		RunE: func(*cobra.Command, []string) error {
			path, err := boardsDBPath()
			if err != nil {
				return err
			}
			db, err := userdb.Open(path)
			if err != nil {
				return err
			}
			defer db.Close()
			boards, err := liveBoards(db)
			if err != nil {
				return err
			}
			if a.json {
				if boards == nil {
					boards = []userdb.Board{}
				}
				return a.printJSON(boards)
			}
			if len(boards) == 0 {
				a.info("No boards are being served")
				return nil
			}
			rows := [][]string{{"NAME", "KEY", "URL", "PID", "STARTED", "FOLDER"}}
			now := time.Now()
			for _, b := range boards {
				rows = append(rows, []string{b.Name, b.Key, b.URL, strconv.Itoa(b.PID), since(b.Started, now), b.Folder})
			}
			return writeRows(a.stdout, rows)
		},
	}
}

// downWait is how long down waits for a board to stop after asking it to, before it kills the process. A test replaces it.
var downWait = 5 * time.Second

func (a *app) downCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:   "down [PORT|FOLDER]",
		Short: "Stop boards started by up or serve",
		Long:  "Stops the board of this project, the board on a port, or the board of a folder, the way Ctrl+C stops diskette serve. --all stops every running board. A board that does not stop within 5 seconds is killed.",
		Args:  maxArgs(1, "down [PORT|FOLDER] [--all]"),
		RunE: func(_ *cobra.Command, argv []string) error {
			var match func(userdb.Board) bool
			target := ""
			switch {
			case all:
				match = func(userdb.Board) bool { return true }
			case len(argv) == 1 && isPort(argv[0]):
				port, _ := strconv.Atoi(argv[0])
				match = func(b userdb.Board) bool { return b.Port == port }
				target = "port " + argv[0]
			default:
				folder := ""
				if len(argv) == 1 {
					abs, err := filepath.Abs(argv[0])
					if err != nil {
						return err
					}
					folder = abs
				} else {
					wd, err := os.Getwd()
					if err != nil {
						return err
					}
					cfg, err := config.Find(wd)
					if err != nil {
						return fail.New(fail.Validation, "this folder is not in a diskette project", "run diskette down --all, or diskette down with a port or folder")
					}
					folder = cfg.Dir
				}
				folder = filepath.Clean(folder)
				match = func(b userdb.Board) bool { return filepath.Clean(b.Folder) == folder }
				target = folder
			}
			path, err := boardsDBPath()
			if err != nil {
				return err
			}
			db, err := userdb.Open(path)
			if err != nil {
				return err
			}
			defer db.Close()
			running, err := liveBoards(db)
			if err != nil {
				return err
			}
			stopped := []userdb.Board{}
			var failed []string
			for _, b := range running {
				if !match(b) {
					continue
				}
				if err := stopBoard(db, b); err != nil {
					failed = append(failed, b.Name+" at "+b.URL+": "+err.Error())
					continue
				}
				stopped = append(stopped, b)
				if !a.json {
					a.info("stopped " + b.Name + " at " + b.URL)
				}
			}
			if a.json {
				if err := a.printJSON(stopped); err != nil {
					return err
				}
			}
			if len(failed) > 0 {
				return fail.New(fail.Internal, "could not stop "+strings.Join(failed, ", "), "stop the process by its id")
			}
			if len(stopped) == 0 {
				message := "No board is being served"
				if target != "" {
					message += " for " + target
				}
				return fail.New(fail.NotFound, message, "run diskette boards")
			}
			return nil
		},
	}
	c.Flags().BoolVar(&all, "all", false, "stop every running board")
	return c
}

// isPort reports whether s is only digits.
func isPort(s string) bool {
	if s == "" {
		return false
	}
	for _, r := range s {
		if r < '0' || r > '9' {
			return false
		}
	}
	return true
}

// stopBoard asks b to shut down with its secret, waits downWait for it to stop answering, then kills its process, and
// removes its row.
func stopBoard(db *userdb.DB, b userdb.Board) error {
	req, err := http.NewRequest(http.MethodPost, probeURL(b)+"/api/v1/shutdown", nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+b.Secret)
	client := &http.Client{Timeout: 2 * time.Second}
	if resp, err := client.Do(req); err == nil {
		resp.Body.Close()
	}
	deadline := time.Now().Add(downWait)
	for alive(b) {
		if time.Now().After(deadline) {
			proc, err := os.FindProcess(b.PID)
			if err != nil {
				return err
			}
			if err := proc.Kill(); err != nil && !errors.Is(err, os.ErrProcessDone) {
				return err
			}
			break
		}
		time.Sleep(100 * time.Millisecond)
	}
	return db.RemoveBoard(b.Folder, b.PID)
}
