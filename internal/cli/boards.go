package cli

import (
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"path/filepath"
	"strconv"
	"sync"
	"time"

	"github.com/spf13/cobra"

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
