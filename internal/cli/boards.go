package cli

import (
	"cmp"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/userdb"
)

// boardsDBPath is where the registry of running boards is kept. A test replaces it.
var boardsDBPath = userdb.Path

// probeURL is the address this machine reaches b by: a board bound to a loopback address is reached on that address,
// one bound to every IPv4 interface on 127.0.0.1, one bound to every IPv6 interface on [::1], and any other on its own
// host.
func probeURL(b userdb.Board) string {
	host := b.Host
	if addr, err := netip.ParseAddr(host); err == nil && addr.IsUnspecified() {
		if addr.Is6() {
			host = "::1"
		} else {
			host = "127.0.0.1"
		}
	}
	return "http://" + net.JoinHostPort(host, strconv.Itoa(b.Port))
}

// resolveFolder is p with its symbolic links followed, or p cleaned when it cannot be resolved.
func resolveFolder(p string) string {
	if resolved, err := filepath.EvalSymlinks(p); err == nil {
		return filepath.Clean(resolved)
	}
	return filepath.Clean(p)
}

// sameFolder reports whether a and b name the same folder: the same path once symbolic links are followed, and on
// Windows with letter case ignored, as its file system does.
func sameFolder(a, b string) bool {
	a, b = resolveFolder(a), resolveFolder(b)
	if runtime.GOOS == "windows" {
		return strings.EqualFold(a, b)
	}
	return a == b
}

// boardState is what a probe learned about a recorded board.
type boardState int

const (
	// answering: the board's meta endpoint replied with the folder the board was started in.
	answering boardState = iota
	// gone: nothing listens on the port, or what does is another project's board.
	gone
	// silent: the probe got no definite answer, as when a busy board replies after the probe gave up.
	silent
)

// connectionRefused reports whether err says nothing listens on the address. Winsock reports WSAECONNREFUSED (10061),
// which Go's syscall.ECONNREFUSED on Windows does not match.
func connectionRefused(err error) bool {
	return errors.Is(err, syscall.ECONNREFUSED) || errors.Is(err, syscall.Errno(10061))
}

// listProbeWait is how long a listing waits for a board's answer, so one stuck board cannot stall a command.
const listProbeWait = 300 * time.Millisecond

// probe asks b's meta endpoint which folder it serves, and waits listProbeWait for the answer.
func probe(b userdb.Board) boardState {
	return probeWithin(b, listProbeWait)
}

// probeWithin is probe with its own wait. The meta endpoint refreshes the board's index first, which takes the better
// part of a second on a Windows runner, so a caller that knows the board is starting waits longer than a listing does.
func probeWithin(b userdb.Board, wait time.Duration) boardState {
	client := &http.Client{Timeout: wait}
	resp, err := client.Get(probeURL(b) + "/api/v1/meta")
	if err != nil {
		if connectionRefused(err) {
			return gone
		}
		return silent
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return silent
	}
	var meta struct {
		Dir string `json:"dir"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&meta); err != nil {
		return silent
	}
	if !sameFolder(meta.Dir, b.Folder) {
		return gone
	}
	return answering
}

// runningBoard is a recorded board that has not been found gone, with whether it answered the last probe.
type runningBoard struct {
	userdb.Board
	// Status is "answering", or "not answering" for a board whose probe got no definite answer.
	Status string `json:"status"`
}

// liveBoards probes every recorded board at once, deletes the rows of the boards that are gone, and returns the rest in
// start order. A board that did not answer in time stays in the list, since a busy board is still running, and deleting
// its row would leave it running where no command can find it.
func liveBoards(db *userdb.DB) ([]runningBoard, error) {
	boards, err := db.Boards()
	if err != nil {
		return nil, err
	}
	states := make([]boardState, len(boards))
	var wg sync.WaitGroup
	for i, b := range boards {
		wg.Add(1)
		go func() {
			defer wg.Done()
			states[i] = probe(b)
		}()
	}
	wg.Wait()
	var live []runningBoard
	for i, b := range boards {
		switch states[i] {
		case answering:
			live = append(live, runningBoard{b, "answering"})
		case silent:
			live = append(live, runningBoard{b, "not answering"})
		default:
			if err := db.RemoveBoard(b.Folder, b.PID); err != nil {
				return nil, err
			}
		}
	}
	return live, nil
}

// openBoards opens the registry of running boards, and returns its path.
func openBoards() (*userdb.DB, string, error) {
	path, err := boardsDBPath()
	if err != nil {
		return nil, "", fail.New(fail.Internal, "could not find the list of running boards: "+err.Error(), "set HOME, or XDG_CONFIG_HOME on Linux")
	}
	db, err := userdb.Open(path)
	if err != nil {
		return nil, path, fail.New(fail.Internal, "could not open the list of running boards: "+err.Error(), "check that "+path+" can be read and written")
	}
	return db, path, nil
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

// servedFolder is a folder served before that no board runs, as boards --all lists it.
type servedFolder struct {
	userdb.Folder
	// Status is always "not running".
	Status string `json:"status"`
}

// idleFolders returns the folders that none of boards runs, in the order given.
func idleFolders(folders []userdb.Folder, boards []userdb.Board) []userdb.Folder {
	var idle []userdb.Folder
	for _, f := range folders {
		if !slices.ContainsFunc(boards, func(b userdb.Board) bool { return sameFolder(b.Folder, f.Folder) }) {
			idle = append(idle, f)
		}
	}
	return idle
}

// startOrder returns folders in the order their boards start in: the projects that set serve.port, then the others, each
// by name and then by path. A board takes the first free port, so a project that sets none could take a port another one
// sets, and among the rest a fixed order keeps the addresses the same as long as the same projects start.
func startOrder(folders []userdb.Folder) []userdb.Folder {
	rank := map[string]int{}
	for _, f := range folders {
		if cfg, err := config.Load(f.Folder); err != nil || cfg.Serve.Port == nil {
			rank[f.Folder] = 1
		}
	}
	return slices.SortedFunc(slices.Values(folders), func(a, b userdb.Folder) int {
		return cmp.Or(
			cmp.Compare(rank[a.Folder], rank[b.Folder]),
			cmp.Compare(strings.ToLower(a.Name), strings.ToLower(b.Name)),
			cmp.Compare(a.Folder, b.Folder),
		)
	})
}

// stillIdle reports whether f is still in the list of folders served before and no board runs it. Starting several boards
// takes a while, in which the user can remove a project or start it on its own. A list that cannot be read counts as
// unchanged.
func stillIdle(db *userdb.DB, f userdb.Folder) bool {
	folders, err := db.Folders()
	if err != nil {
		return true
	}
	boards, err := db.Boards()
	if err != nil {
		return true
	}
	return slices.ContainsFunc(idleFolders(folders, boards), func(i userdb.Folder) bool { return i.Folder == f.Folder })
}

func (a *app) boardsCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:     "boards",
		Short:   "List the boards running on this machine",
		Example: examples("diskette boards", "diskette boards --all"),
		Long:    "Lists the boards started by diskette serve or diskette up, from any folder. A board that is gone is dropped from the list. A board that is running but did not answer in time shows not answering where its start time would be, and has the status not answering in JSON. With --all it also lists the folders served before that no board runs, the ones the tray offers to start, with not running where the start time would be.",
		Args:    args(0, "boards"),
		RunE: func(*cobra.Command, []string) error {
			db, _, err := openBoards()
			if err != nil {
				return err
			}
			defer db.Close()
			boards, err := liveBoards(db)
			if err != nil {
				return err
			}
			var idle []servedFolder
			if all {
				folders, err := db.Folders()
				if err != nil {
					return err
				}
				var running []userdb.Board
				for _, b := range boards {
					running = append(running, b.Board)
				}
				for _, f := range idleFolders(folders, running) {
					idle = append(idle, servedFolder{f, "not running"})
				}
			}
			if a.json {
				list := []any{}
				for _, b := range boards {
					list = append(list, b)
				}
				for _, f := range idle {
					list = append(list, f)
				}
				return a.printJSON(list)
			}
			if len(boards) == 0 && len(idle) == 0 {
				a.info("No boards are being served")
				return nil
			}
			rows := [][]string{{"NAME", "KEY", "URL", "PID", "STARTED", "FOLDER"}}
			now := time.Now()
			for _, b := range boards {
				started := since(b.Started, now)
				if b.Status != "answering" {
					started = b.Status
				}
				rows = append(rows, []string{b.Name, b.Key, b.URL, strconv.Itoa(b.PID), started, b.Folder})
			}
			for _, f := range idle {
				rows = append(rows, []string{f.Name, f.Key, "-", "-", "not running", f.Folder.Folder})
			}
			return writeRows(a.stdout, rows, nil)
		},
	}
	c.Flags().BoolVar(&all, "all", false, "also list the folders served before that no board runs")
	return c
}

// downWait is how long down waits for a board to stop after asking it to, before it kills the process. A test replaces it.
var downWait = 5 * time.Second

// currentProject returns the folder of the diskette project that holds the working directory. Outside a project it
// refuses with hint, which each command words for its own use.
func currentProject(hint string) (string, error) {
	wd, err := os.Getwd()
	if err != nil {
		return "", err
	}
	cfg, err := config.Find(wd)
	if err != nil {
		// config.Find words the missing project as "not a diskette project"; any other error is a config that could not
		// be read, which the user needs to see.
		if !strings.HasPrefix(err.Error(), "not a diskette project") {
			return "", err
		}
		return "", fail.New(fail.Validation, "this folder is not in a diskette project", hint)
	}
	return cfg.Dir, nil
}

func (a *app) downCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:     "down [PORT|FOLDER]",
		Short:   "Stop boards started by up or serve",
		Example: examples("diskette down", "diskette down 7700", "diskette down --all"),
		Long:    "Stops the board of this project, the board on a port, or the board of a folder, the way Ctrl+C stops diskette serve. --all stops every running board. A board that does not stop within 5 seconds is killed.",
		Args:    maxArgs(1, "down [PORT|FOLDER] [--all]"),

		ValidArgsFunction: positional(completeFolder),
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
					dir, err := currentProject("run diskette down --all, or diskette down with a port or folder")
					if err != nil {
						return err
					}
					folder = dir
				}
				match = func(b userdb.Board) bool { return sameFolder(b.Folder, folder) }
				target = filepath.Clean(folder)
			}
			db, _, err := openBoards()
			if err != nil {
				return err
			}
			defer db.Close()
			running, err := liveBoards(db)
			if err != nil {
				return err
			}
			var matched []runningBoard
			for _, b := range running {
				if match(b.Board) {
					matched = append(matched, b)
				}
			}
			// Each board gets its own wait, so a few stuck boards cost one wait in all.
			errs := make([]error, len(matched))
			var wg sync.WaitGroup
			for i, b := range matched {
				wg.Add(1)
				go func() {
					defer wg.Done()
					errs[i] = stopBoard(db, b.Board)
				}()
			}
			wg.Wait()
			stopped := []userdb.Board{}
			var failed []string
			for i, b := range matched {
				if errs[i] != nil {
					failed = append(failed, b.Name+" at "+b.URL+": "+errs[i].Error())
					continue
				}
				stopped = append(stopped, b.Board)
				if !a.json {
					a.info("stopped " + b.Name + " at " + b.URL)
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
			if a.json {
				return a.printJSON(stopped)
			}
			return nil
		},
	}
	c.Flags().BoolVar(&all, "all", false, "stop every running board")
	return c
}

func (a *app) forgetCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "forget [FOLDER...]",
		Short:   "Remove folders from the list the tray offers to start",
		Example: examples("diskette forget", "diskette forget ~/projects/shop"),
		Long:    "Removes folders from the list of folders served before, which the tray offers to start, or this project's folder when none is named. Every folder is checked before any is removed: a folder whose board is running, or that is not in the list, is refused and nothing is removed. diskette boards --all lists the folders.",

		ValidArgsFunction: completeFolder,
		RunE: func(_ *cobra.Command, argv []string) error {
			var folders []string
			if len(argv) == 0 {
				dir, err := currentProject("name a folder, or run diskette boards --all to list them")
				if err != nil {
					return err
				}
				folders = append(folders, filepath.Clean(dir))
			}
			for _, arg := range argv {
				abs, err := filepath.Abs(arg)
				if err != nil {
					return err
				}
				folders = append(folders, filepath.Clean(abs))
			}
			db, _, err := openBoards()
			if err != nil {
				return err
			}
			defer db.Close()
			served, err := db.Folders()
			if err != nil {
				return err
			}
			running, err := liveBoards(db)
			if err != nil {
				return err
			}
			var kept []userdb.Folder
			for _, folder := range folders {
				// A running board's folder is also in the list, so the running check comes first.
				for _, b := range running {
					if sameFolder(b.Folder, folder) {
						return fail.New(fail.Validation, b.Name+" is running at "+b.URL, "stop it first: diskette down "+folder)
					}
				}
				found := false
				for _, f := range served {
					if !sameFolder(f.Folder, folder) {
						continue
					}
					found = true
					if !slices.ContainsFunc(kept, func(k userdb.Folder) bool { return k.Folder == f.Folder }) {
						kept = append(kept, f)
					}
				}
				if !found {
					return fail.New(fail.NotFound, folder+" is not in the list of folders served before", "run diskette boards --all to list them")
				}
			}
			// The stored path is removed, so a path through a symbolic link removes the right row.
			for _, f := range kept {
				if err := db.RemoveFolder(f.Folder); err != nil {
					return err
				}
				if !a.json {
					a.info("removed " + f.Name + " (" + f.Folder + ") from the tray")
				}
			}
			if a.json {
				return a.printJSON(kept)
			}
			return nil
		},
	}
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

// stopBoard asks b to shut down with its secret, waits downWait for it to stop, then kills its process, and removes its
// row. It kills only a board that accepted the request: any other answer means the process on that port may not be the
// one the row names, and the pid may belong to something else by now.
func stopBoard(db *userdb.DB, b userdb.Board) error {
	req, err := http.NewRequest(http.MethodPost, probeURL(b)+"/api/v1/shutdown", nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+b.Secret)
	client := &http.Client{Timeout: 2 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		if connectionRefused(err) {
			return db.RemoveBoard(b.Folder, b.PID)
		}
		return errors.New("the board did not answer the request to stop")
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusAccepted {
		return fmt.Errorf("the board refused the request to stop, with status %d", resp.StatusCode)
	}
	deadline := time.Now().Add(downWait)
	for probe(b) != gone {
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
