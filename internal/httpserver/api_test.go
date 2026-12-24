package httpserver_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/cli"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/store"
)

func TestMetaListsTheKeys(t *testing.T) {
	for _, c := range []struct {
		keys []string
		want []any
	}{
		{nil, []any{"ABC"}},
		{[]string{"ABC", "DEF", "GHI"}, []any{"ABC", "DEF", "GHI"}},
	} {
		_, h := openKeys(t, fstest.MapFS{}, c.keys...)
		w := get(h, "/api/v1/meta")
		meta, _ := decode(t, w.Body.Bytes()).(map[string]any)
		if w.Code != http.StatusOK || meta["key"] != "ABC" || !reflect.DeepEqual(meta["keys"], c.want) {
			t.Errorf("%v: %d %s", c.keys, w.Code, w.Body)
		}
	}
}

// TestMetaGivesTheServersToday sets the clock to an instant whose calendar day in the clock's zone differs from UTC's.
func TestMetaGivesTheServersToday(t *testing.T) {
	svc, h := openKeys(t, fstest.MapFS{})
	svc.Now = func() time.Time { return time.Date(2026, 11, 3, 6, 0, 0, 0, time.FixedZone("", 14*3600)) }
	w := get(h, "/api/v1/meta")
	meta, _ := decode(t, w.Body.Bytes()).(map[string]any)
	if w.Code != http.StatusOK || meta["today"] != "2026-11-03" {
		t.Errorf("%d %s", w.Code, w.Body)
	}
}

// decode reads one JSON value.
func decode(t *testing.T, data []byte) any {
	t.Helper()
	var v any
	if err := json.Unmarshal(data, &v); err != nil {
		t.Fatalf("%v: %s", err, data)
	}
	return v
}

func TestTheAPIReturnsWhatTheCLIPrints(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	points := 3
	for _, in := range []domain.NewTicket{{Title: "Cache the config", Labels: []string{"perf"}, Points: &points}, {Title: "Fix the parser", Type: "bug"}} {
		if _, err := svc.Create(in); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := svc.Link("ABC-0001", "blocks", "ABC-0002"); err != nil {
		t.Fatal(err)
	}
	if _, _, err := svc.Doc("ABC-0001", "spec"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Comment("ABC-0001", domain.NewComment{Text: "Looks <right> & done."}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One", Goal: "Ship it."}); err != nil {
		t.Fatal(err)
	}
	wiki := svc.Config().WikiDir()
	if err := os.MkdirAll(wiki, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(wiki, "home.md"), []byte("# Home <wiki> & more\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	t.Chdir(svc.Config().Dir)

	for _, c := range []struct {
		target string
		status int
		args   []string
	}{
		{"/api/v1/tickets", 200, []string{"list", "--json"}},
		{"/api/v1/tickets?q=" + url.QueryEscape("type=bug parser"), 200, []string{"list", "type=bug", "parser", "--json"}},
		{"/api/v1/tickets?all=1&q=nothing", 200, []string{"list", "--all", "nothing", "--json"}},
		{"/api/v1/wiki/pages", 200, []string{"wiki", "list", "--json"}},
		{"/api/v1/wiki/pages/home", 200, []string{"wiki", "show", "home", "--json"}},
		{"/api/v1/wiki/pages/hom", 404, []string{"wiki", "show", "hom", "--json"}},
		{"/api/v1/wiki/pages/../config", 422, []string{"wiki", "show", "../config", "--json"}},
		{"/api/v1/tickets/ABC-0001", 200, []string{"show", "ABC-0001", "--json"}},
		{"/api/v1/sprints", 200, []string{"sprint", "list", "--json"}},
		{"/api/v1/sprints/SPRINT-0001", 200, []string{"sprint", "show", "SPRINT-0001", "--json"}},
		{"/api/v1/sprints/SPRINT-0099", 404, []string{"sprint", "show", "SPRINT-0099", "--json"}},
		{"/api/v1/sprints/current", 422, []string{"sprint", "show", "current", "--json"}},
		{"/api/v1/tickets/ABC-0099", 404, []string{"show", "ABC-0099", "--json"}},
		{"/api/v1/tickets?q=" + url.QueryEscape("bogus=1"), 422, []string{"list", "bogus=1", "--json"}},
	} {
		w := get(h, c.target)
		var out, errOut bytes.Buffer
		cli.Execute(c.args, strings.NewReader(""), &out, &errOut)
		if w.Code != c.status || !reflect.DeepEqual(decode(t, w.Body.Bytes()), decode(t, out.Bytes())) {
			t.Errorf("%s: %d\napi %s\ncli %s%s", c.target, w.Code, w.Body, out.String(), errOut.String())
		}
	}
	if _, err := svc.AddToSprint("SPRINT-0001", []string{"ABC-0001"}); err != nil {
		t.Fatal(err)
	}
	w := get(h, "/api/v1/tickets?q="+url.QueryEscape("sprint=none"))
	var out, errOut bytes.Buffer
	cli.Execute([]string{"list", "sprint=none", "--json"}, strings.NewReader(""), &out, &errOut)
	if listed, _ := decode(t, w.Body.Bytes()).([]any); w.Code != 200 || len(listed) != 1 || listed[0].(map[string]any)["code"] != "ABC-0002" || !reflect.DeepEqual(decode(t, w.Body.Bytes()), decode(t, out.Bytes())) {
		t.Errorf("sprint=none: %d %s\ncli %s%s", w.Code, w.Body, out.String(), errOut.String())
	}
	if w := get(h, "/api/v1/tickets/ABC-0001"); !strings.Contains(w.Body.String(), `"body":"Looks <right> & done.\n"`) {
		t.Errorf("escaped: %s", w.Body)
	}
}

func TestAReadWaitsOnAWriterThenReportsTheLock(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	was := lock.Timeout
	lock.Timeout = 100 * time.Millisecond
	t.Cleanup(func() { lock.Timeout = was })
	held, err := lock.Acquire(svc.Config().StateDir())
	if err != nil {
		t.Fatal(err)
	}
	defer held.Release()
	if w := get(h, "/api/v1/sprints"); w.Code != http.StatusServiceUnavailable || !strings.Contains(w.Body.String(), `"code":"lock_busy"`) {
		t.Errorf("%d %s", w.Code, w.Body)
	}
}

func TestSprintReadsHaveTheHashOfTheFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	planned, err := svc.NewSprint(domain.SprintInput{Name: "One", Goal: "Ship it."})
	if err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(planned.Path)))
	if err != nil {
		t.Fatal(err)
	}
	want := store.HashBytes(data)
	list, _ := decode(t, get(h, "/api/v1/sprints").Body.Bytes()).([]any)
	if len(list) != 1 || list[0].(map[string]any)["hash"] != want {
		t.Errorf("list %v, want hash %s", list, want)
	}
	shown, _ := decode(t, get(h, "/api/v1/sprints/SPRINT-0001").Body.Bytes()).(map[string]any)
	if shown["hash"] != want || shown["goal"] != "Ship it." || shown["body"] == "" {
		t.Errorf("show %v, want hash %s", shown, want)
	}
	if w := get(h, "/api/v1/sprints/SPRINT-0099"); w.Code != http.StatusNotFound || !strings.Contains(w.Body.String(), `"code":"not_found"`) {
		t.Errorf("unknown: %d %s", w.Code, w.Body)
	}
}

func TestMetaReportsTheSprintsSetting(t *testing.T) {
	svc, h := openKeys(t, fstest.MapFS{})
	for _, want := range []bool{true, false} {
		if !want {
			if err := config.SetSprints(svc.Config().Dir, false); err != nil {
				t.Fatal(err)
			}
		}
		w := get(h, "/api/v1/meta")
		meta, _ := decode(t, w.Body.Bytes()).(map[string]any)
		if w.Code != http.StatusOK || meta["sprints"] != want {
			t.Errorf("want %v: %d %s", want, w.Code, w.Body)
		}
	}
}
