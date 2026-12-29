package httpserver

import (
	"context"
	"encoding/json"
	"fmt"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/store"
)

// pingInterval is how often a stream sends a comment, so proxies and sleeping laptops notice a dead connection.
var pingInterval = 15 * time.Second

// folder is what a refresh saw of one ticket folder: where it is, how many files are below it, the newest modification
// time among them and the modification time of the code's history folder.
type folder struct {
	path    string
	files   int
	newest  int64
	history int64
}

// refresh brings the index up to date with the files and announces each ticket, each sprint file and each wiki page that
// changed since the last refresh. A sprint event carries the sprint's code and an empty hash.
// The index reports what this process found changed. Another process, such as the CLI, refreshes the same index
// after its own writes, so a ticket added, moved or edited there is found through its folder, which also changes
// when a comment or a document is added. The first refresh only records the folders and the pages.
func (s *Server) refresh() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	ch, err := s.svc.Refresh()
	if err != nil {
		return err
	}
	cfg := s.svc.Config()
	dirs, err := store.TicketFolders(cfg.TicketsDir(), cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	seen := make(map[string]folder, len(dirs))
	for _, dir := range dirs {
		// A second folder of a code may hold only what a branch switch left behind, so the one with the ticket counts.
		if _, ok := seen[filepath.Base(dir)]; ok && !store.HoldsTicket(dir) {
			continue
		}
		f := fingerprint(dir)
		// The history folder is outside the ticket's, and an entry can be written after that folder was last seen.
		if info, err := os.Stat(store.HistoryDir(cfg.StateDir(), filepath.Base(dir))); err == nil {
			f.history = info.ModTime().UnixNano()
		}
		seen[filepath.Base(dir)] = f
	}
	last := s.folders
	s.folders = seen
	sprints := sprintFiles(cfg.TicketsDir())
	lastSprints := s.sprintFolders
	s.sprintFolders = sprints
	lastPages := s.pageStamps
	forgetMoves := s.svc.MovesSoFar()
	pages, err := s.svc.WikiStamps()
	if err != nil {
		// A failed listing says nothing about the pages, so the last one stands and the tickets are still announced.
		pages = lastPages
	} else {
		defer forgetMoves()
	}
	s.pageStamps = pages
	if last == nil || lastSprints == nil {
		return nil
	}
	kinds := map[string]string{}
	for kind, codes := range map[string][]string{"added": ch.Added, "updated": ch.Updated, "removed": ch.Removed, "moved": ch.Moved} {
		for _, code := range codes {
			kinds[code] = kind
		}
	}
	for code, now := range seen {
		if kinds[code] != "" {
			continue
		}
		before, ok := last[code]
		switch {
		case !ok:
			kinds[code] = "added"
		case before.path != now.path:
			kinds[code] = "moved"
		case before != now:
			kinds[code] = "updated"
		}
	}
	for code := range last {
		if _, ok := seen[code]; !ok && kinds[code] == "" {
			kinds[code] = "removed"
		}
	}
	codes := make([]string, 0, len(kinds))
	for code := range kinds {
		codes = append(codes, code)
	}
	sort.Slice(codes, func(i, j int) bool { return store.CodeLess(codes[i], codes[j]) })
	for _, code := range codes {
		e := api.Event{Kind: kinds[code], Code: code}
		if e.Kind != "removed" {
			// A folder whose ticket file does not parse has no indexed ticket, and is announced without a hash.
			if t, err := s.svc.Get(code); err == nil {
				e.Hash = t.Hash
			}
		}
		s.publish(e)
	}
	s.announceSprints(lastSprints, sprints)
	s.announcePages(lastPages, pages)
	return nil
}

// sprintFiles fingerprints each sprint file under the tickets folder by its code. A missing folder has no sprints.
func sprintFiles(ticketsDir string) map[string]folder {
	dir := filepath.Join(ticketsDir, "sprints")
	found := map[string]folder{}
	entries, _ := os.ReadDir(dir)
	for _, e := range entries {
		code, ok := store.SprintCode(e.Name())
		if !ok || e.IsDir() {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		found[code] = folder{path: filepath.Join(dir, e.Name()), files: 1, newest: info.ModTime().UnixNano()}
	}
	return found
}

// announceSprints publishes each sprint that was added, changed or removed between two refreshes, without a hash.
// The caller holds mu.
func (s *Server) announceSprints(before, now map[string]folder) {
	kinds := map[string]string{}
	for code, f := range now {
		if old, ok := before[code]; !ok {
			kinds[code] = "added"
		} else if old != f {
			kinds[code] = "updated"
		}
	}
	for code := range before {
		if _, ok := now[code]; !ok {
			kinds[code] = "removed"
		}
	}
	codes := make([]string, 0, len(kinds))
	for code := range kinds {
		codes = append(codes, code)
	}
	sort.Slice(codes, func(i, j int) bool { return store.CodeLess(codes[i], codes[j]) })
	for _, code := range codes {
		s.publish(api.Event{Kind: kinds[code], Code: code})
	}
}

// announcePages publishes each wiki page that was added, changed or removed between two refreshes, with the hash of a
// page that can be read, and with the new path of a removed page that this server renamed. A nil before means no listing
// has succeeded yet, so there is nothing to compare with. The caller holds mu.
func (s *Server) announcePages(before, now map[string]domain.PageStamp) {
	if before == nil {
		return
	}
	kinds := map[string]string{}
	for page, stamp := range now {
		if old, ok := before[page]; !ok {
			kinds[page] = "added"
		} else if old != stamp {
			kinds[page] = "updated"
		}
	}
	for page := range before {
		if _, ok := now[page]; !ok {
			kinds[page] = "removed"
		}
	}
	pages := make([]string, 0, len(kinds))
	for page := range kinds {
		pages = append(pages, page)
	}
	sort.Strings(pages)
	for _, page := range pages {
		e := api.Event{Kind: kinds[page], Page: page}
		if e.Kind != "removed" {
			if p, err := s.svc.WikiPage(page); err == nil {
				e.Hash = p.Hash
			}
		} else if to, ok := s.svc.MovedTo(page); ok {
			// The new page may be gone again by now.
			if _, there := now[to]; there {
				e.To = to
			}
		}
		s.publish(e)
	}
}

// fingerprint counts the files below a ticket folder and finds the newest modification time among them. A file that
// goes away during the walk is skipped. It reads the folder through os.DirFS so a symlinked ticket folder is followed,
// as the index follows it.
func fingerprint(dir string) folder {
	f := folder{path: dir}
	_ = fs.WalkDir(os.DirFS(dir), ".", func(_ string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		info, err := d.Info()
		if err != nil {
			return nil
		}
		f.files++
		f.newest = max(f.newest, info.ModTime().UnixNano())
		return nil
	})
	return f
}

// publish sends e to every open stream. The caller holds mu. A stream 64 events behind is closed, and its
// EventSource reconnects and reloads.
func (s *Server) publish(e api.Event) {
	for ch := range s.subs {
		select {
		case ch <- e:
		default:
			delete(s.subs, ch)
			close(ch)
		}
	}
}

func (s *Server) subscribe() chan api.Event {
	ch := make(chan api.Event, 64)
	s.mu.Lock()
	s.subs[ch] = true
	s.mu.Unlock()
	return ch
}

func (s *Server) unsubscribe(ch chan api.Event) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.subs[ch] {
		delete(s.subs, ch)
		close(ch)
	}
}

// Watch refreshes once a second while at least one stream is open, until ctx is done, so a change made outside the
// board reaches every browser without a request. A refresh that fails is reported by the next API read.
func (s *Server) Watch(ctx context.Context) {
	tick := time.NewTicker(time.Second)
	defer tick.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
			s.mu.Lock()
			open := len(s.subs) > 0
			s.mu.Unlock()
			if open {
				_ = s.refresh()
			}
		}
	}
}

// events streams the live updates as Server-Sent Events: a retry line, one data frame per event and a ping comment
// every pingInterval.
func (s *Server) events(w http.ResponseWriter, r *http.Request) {
	ch := s.subscribe()
	defer s.unsubscribe(ch)
	rc := http.NewResponseController(w)
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	fmt.Fprint(w, "retry: 2000\n\n")
	if err := rc.Flush(); err != nil {
		return
	}
	ping := time.NewTicker(pingInterval)
	defer ping.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case e, ok := <-ch:
			if !ok {
				return
			}
			data, _ := json.Marshal(e)
			fmt.Fprintf(w, "data: %s\n\n", data)
		case <-ping.C:
			fmt.Fprint(w, ": ping\n\n")
		}
		if err := rc.Flush(); err != nil {
			return
		}
	}
}
