package httpserver_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/url"
	"reflect"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/cli"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/lock"
)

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
	t.Chdir(svc.Config().Dir)

	for _, c := range []struct {
		target string
		status int
		args   []string
	}{
		{"/api/v1/tickets", 200, []string{"list", "--json"}},
		{"/api/v1/tickets?q=" + url.QueryEscape("type=bug parser"), 200, []string{"list", "type=bug", "parser", "--json"}},
		{"/api/v1/tickets?all=1&q=nothing", 200, []string{"list", "--all", "nothing", "--json"}},
		{"/api/v1/tickets/ABC-0001", 200, []string{"show", "ABC-0001", "--json"}},
		{"/api/v1/sprints", 200, []string{"sprint", "list", "--json"}},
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
