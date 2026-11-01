package httpserver_test

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"regexp"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/cli"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
	"github.com/lioneil/diskette/internal/store"
)

// local is this machine's loopback address, self its address on the network, and lan another device's.
const (
	local = "127.0.0.1"
	self  = "192.168.1.20"
	lan   = "192.168.1.30"
)

// request sends h a request with a JSON body, or none when body is empty, from the address from. A request from
// loopback reaches the board on 127.0.0.1; any other reaches it on its LAN address, which the test allows with
// AllowHosts("192.168.1.20").
func request(h http.Handler, from, method, target, body string) *httptest.ResponseRecorder {
	var reader io.Reader
	if body != "" {
		reader = strings.NewReader(body)
	}
	r := httptest.NewRequest(method, target, reader)
	r.Host = local + ":7700"
	if from != local {
		r.Host = self + ":7700"
	}
	accepted, _ := net.ResolveTCPAddr("tcp", r.Host)
	r = r.WithContext(context.WithValue(r.Context(), http.LocalAddrContextKey, accepted))
	r.RemoteAddr = from + ":50123"
	if body != "" {
		r.Header.Set("Content-Type", "application/json")
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestAStaleEditGetsTheCurrentFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	ticket, err := svc.Create(domain.NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	high := "High"
	if _, err := svc.Update("ABC-0001", domain.Edit{Priority: &high}); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(ticket.Path)))
	if err != nil {
		t.Fatal(err)
	}
	current := store.HashBytes(data)

	w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache it once","expected_hash":"`+ticket.Hash+`"}`)
	var got struct {
		Error struct{ Code, Message, Hint, Hash, Content string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	e := got.Error
	if w.Code != http.StatusConflict || e.Code != "conflict" || e.Message != "ABC-0001 changed since it was read" || e.Hint != "its current hash is "+current || e.Hash != current || e.Content != string(data) {
		t.Fatalf("stale: %d %s", w.Code, w.Body)
	}

	// Keep mine: the same edit again with the hash the conflict returned.
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache it once","expected_hash":"`+e.Hash+`"}`)
	if saved, _ := decode(t, w.Body.Bytes()).(map[string]any); w.Code != http.StatusOK || saved["title"] != "Cache it once" || saved["priority"] != "High" {
		t.Errorf("keep mine: %d %s", w.Code, w.Body)
	}

	for _, body := range []string{`{"title":"Overwrite"}`, `{"title":"Overwrite","expected_hash":""}`} {
		w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", body)
		if w.Code != http.StatusPreconditionRequired || w.Body.String() != `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}`+"\n" {
			t.Errorf("%s: %d %s", body, w.Code, w.Body)
		}
	}
}

func TestBadWritesAreRefusedWithTheirStatus(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	huge := `{"title":"` + strings.Repeat("a", 1<<20) + `"}`
	for _, c := range []struct {
		method, target, body string
		status               int
		want                 string
	}{
		{"POST", "/api/v1/tickets", `{"title":"A","colour":"red"}`, 400, `{"error":{"code":"validation","message":"unknown field \"colour\""}}`},
		{"POST", "/api/v1/tickets", huge, 400, `{"error":{"code":"validation","message":"the request body is over 1 MiB"}}`},
		{"POST", "/api/v1/tickets", `{"title":`, 400, `{"error":{"code":"validation","message":"the request body is not valid JSON: unexpected EOF"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A"} {}`, 400, `{"error":{"code":"validation","message":"the request body is not valid JSON: more than one JSON value"}}`},
		{"POST", "/api/v1/tickets", "", 400, `{"error":{"code":"validation","message":"the request needs a JSON body"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Hihg"}`, 422, `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Lowest"}`, 422, `{"error":{"code":"validation","message":"priority \"Lowest\" is not valid","hint":"use Trivial"}}`},
		{"PATCH", "/api/v1/tickets/ABC-0099", `{"title":"A","expected_hash":"x"}`, 404, `{"error":{"code":"not_found","message":"no ticket ABC-0099","hint":"run diskette list --all to see every code"}}`},
		{"PUT", "/api/v1/tickets/ABC-0001", `{}`, 404, `{"error":{"code":"not_found","message":"no route PUT /api/v1/tickets/ABC-0001"}}`},
	} {
		w := request(h, local, c.method, c.target, c.body)
		if w.Code != c.status || w.Body.String() != c.want+"\n" {
			t.Errorf("%s %s %.40s: %d %s", c.method, c.target, c.body, w.Code, w.Body)
		}
	}
}

// twins makes two projects with the key ABC and Ada on the team, both acting as Ada: one served by the returned
// server, the other the working directory, where the command line runs.
func twins(t *testing.T) (*domain.Service, *httpserver.Server, string, string) {
	t.Helper()
	var dirs [2]string
	for i := range dirs {
		dirs[i] = t.TempDir()
		if _, err := config.Init(dirs[i], "ABC", "Shop"); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(dirs[i], config.TeamFile), []byte("- {handle: ada, name: Ada Lovelace}\n"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	cfg, err := config.Load(dirs[0])
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	t.Cleanup(func() { svc.Close() })
	if _, err := svc.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	t.Chdir(dirs[1])
	if code := cli.Execute([]string{"whoami", "ada"}, strings.NewReader(""), io.Discard, io.Discard); code != 0 {
		t.Fatalf("whoami exit %d", code)
	}
	return svc, httpserver.New(svc, fstest.MapFS{}), dirs[0], dirs[1]
}

// stamps matches the frontmatter lines holding the time of a write, which differ between two projects.
var stamps = regexp.MustCompile(`(?m)^(created|updated|resolved): .*\n`)

// files reads every file under dir's docs/dev by its path from there, without the time stamps.
func files(t *testing.T, dir string) map[string]string {
	t.Helper()
	out := map[string]string{}
	root := filepath.Join(dir, "docs", "dev")
	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(root, path)
		out[filepath.ToSlash(rel)] = stamps.ReplaceAllString(string(data), "")
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return out
}

// unstamped decodes one JSON value, without the time stamps and the hash, which differ between two projects.
func unstamped(t *testing.T, data []byte) any {
	t.Helper()
	v := decode(t, data)
	if m, ok := v.(map[string]any); ok {
		for _, key := range []string{"created", "updated", "resolved", "hash"} {
			delete(m, key)
		}
	}
	return v
}

func TestWritesChangeTheFilesAsTheCLIDoes(t *testing.T) {
	svc, h, served, here := twins(t)
	for _, c := range []struct {
		method, target, body string
		status               int
		args                 []string
		// same is set when the command prints with --json what the API answers.
		same bool
	}{
		{"POST", "/api/v1/tickets", `{"title":"Cache the config","priority":"High","assignee":"ada","points":3,"column":"todo"}`, 201, []string{"new", "Cache the config", "--priority", "High", "--assignee", "ada", "--points", "3", "--column", "todo", "--json"}, true},
		{"POST", "/api/v1/tickets", `{"title":"Fix the parser","type":"bug"}`, 201, []string{"new", "Fix the parser", "--type", "bug", "--json"}, true},
		{"PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache the resolved config","labels":["perf"],"body":"Read it once.","expected_hash":"HASH"}`, 200, []string{"edit", "ABC-0001", "--title", "Cache the resolved config", "--label", "perf", "--body", "Read it once.", "--json"}, true},
		{"POST", "/api/v1/tickets/ABC-0002/move", `{"column":"todo","position":0}`, 200, []string{"move", "ABC-0002", "todo", "--index", "0", "--json"}, true},
		{"POST", "/api/v1/tickets/ABC-0001/links", `{"kind":"blocks","target":"ABC-0002"}`, 200, []string{"link", "ABC-0001", "blocks", "ABC-0002"}, false},
		{"POST", "/api/v1/tickets/ABC-0001/docs", `{"kind":"spec"}`, 201, []string{"doc", "ABC-0001", "spec"}, false},
		{"POST", "/api/v1/tickets/ABC-0001/docs", `{"kind":"spec"}`, 200, []string{"doc", "ABC-0001", "spec"}, false},
		{"DELETE", "/api/v1/tickets/ABC-0001/links", `{"kind":"blocks","target":"ABC-0002"}`, 200, []string{"unlink", "ABC-0001", "blocks", "ABC-0002"}, false},
		{"DELETE", "/api/v1/tickets/ABC-0002", "", 200, []string{"delete", "ABC-0002", "--json"}, true},
		{"DELETE", "/api/v1/tickets/ABC-0001?hard=1", "", 204, []string{"delete", "ABC-0001", "--hard", "--yes"}, false},
	} {
		body := c.body
		if strings.Contains(body, "HASH") {
			ticket, err := svc.Get("ABC-0001")
			if err != nil {
				t.Fatal(err)
			}
			body = strings.ReplaceAll(body, "HASH", ticket.Hash)
		}
		w := request(h, local, c.method, c.target, body)
		var out, errOut bytes.Buffer
		if code := cli.Execute(c.args, strings.NewReader(""), &out, &errOut); code != 0 || w.Code != c.status {
			t.Fatalf("%s %s: %d %s\ncli exit %d %s", c.method, c.target, w.Code, w.Body, code, errOut.String())
		}
		if c.same && !reflect.DeepEqual(unstamped(t, w.Body.Bytes()), unstamped(t, out.Bytes())) {
			t.Errorf("%s %s answered\n%s\nthe command printed\n%s", c.method, c.target, w.Body, out.String())
		}
		if api, cmd := files(t, served), files(t, here); !reflect.DeepEqual(api, cmd) {
			t.Errorf("%s %s left the files\n%v\nthe command left\n%v", c.method, c.target, api, cmd)
		}
	}
}

func TestAMoveNeedsATicketAndAColumn(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		target, body string
		status       int
		want         string
	}{
		{"/api/v1/tickets/ABC-0099/move", `{"column":"todo"}`, 404, `{"error":{"code":"not_found","message":"no ticket ABC-0099","hint":"run diskette list --all to see every code"}}`},
		{"/api/v1/tickets/ABC-0001/move", `{"column":"doing"}`, 422, `{"error":{"code":"validation","message":"column \"doing\" is not valid","hint":"did you mean done?"}}`},
	} {
		w := request(h, local, "POST", c.target, c.body)
		if w.Code != c.status || w.Body.String() != c.want+"\n" {
			t.Errorf("%s: %d %s", c.target, w.Code, w.Body)
		}
	}
}

func TestAWriteIsAnnouncedToOpenBoardsAtOnce(t *testing.T) {
	*httpserver.PingInterval = 50 * time.Millisecond
	t.Cleanup(func() { *httpserver.PingInterval = 15 * time.Second })
	_, h := open(t, fstest.MapFS{})
	ts := httptest.NewServer(h)
	defer ts.Close()

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Get(ts.URL + "/api/v1/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	lines := make(chan string, 16)
	go func() {
		stream := bufio.NewReader(resp.Body)
		for {
			line, err := stream.ReadString('\n')
			if err != nil {
				close(lines)
				return
			}
			lines <- strings.TrimSuffix(line, "\n")
		}
	}()

	created, err := client.Post(ts.URL+"/api/v1/tickets", "application/json", strings.NewReader(`{"title":"Cache the config"}`))
	if err != nil {
		t.Fatal(err)
	}
	data, err := io.ReadAll(created.Body)
	created.Body.Close()
	if err != nil {
		t.Fatal(err)
	}
	ticket, _ := decode(t, data).(map[string]any)
	if created.StatusCode != http.StatusCreated {
		t.Fatalf("create: %d %s", created.StatusCode, data)
	}
	// No watcher runs here, so only the write's own refresh can announce the ticket.
	want := `data: {"kind":"added","code":"ABC-0001","hash":"` + ticket["hash"].(string) + `"}`
	deadline := time.After(time.Second)
	for {
		select {
		case line := <-lines:
			if line == want {
				return
			}
		case <-deadline:
			t.Fatalf("no %s", want)
		}
	}
}

func TestOnlyThisMachineWritesUntilWritesAreAllowed(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	h.AllowHosts("192.168.1.20")
	canWrite := func(from string) any {
		t.Helper()
		meta, _ := decode(t, request(h, from, "GET", "/api/v1/meta", "").Body.Bytes()).(map[string]any)
		return meta["can_write"]
	}
	w := request(h, lan, "POST", "/api/v1/tickets", `{"title":"From the phone"}`)
	if w.Code != http.StatusForbidden || w.Body.String() != `{"error":{"code":"forbidden","message":"only the machine serving this board can change its tickets","hint":"restart diskette serve with --allow-writes"}}`+"\n" {
		t.Errorf("another device: %d %s", w.Code, w.Body)
	}
	if got := canWrite(lan); got != false {
		t.Errorf("can_write for another device: %v", got)
	}
	if w := request(h, lan, "GET", "/api/v1/tickets", ""); w.Code != http.StatusOK {
		t.Errorf("a read from another device: %d %s", w.Code, w.Body)
	}
	if w := request(h, local, "POST", "/api/v1/tickets", `{"title":"From the laptop"}`); w.Code != http.StatusCreated {
		t.Errorf("this machine: %d %s", w.Code, w.Body)
	}
	if got := canWrite(local); got != true {
		t.Errorf("can_write for this machine: %v", got)
	}
	// A browser on this machine that opens the LAN address serve prints connects from that address.
	if w := request(h, self, "POST", "/api/v1/tickets", `{"title":"From the laptop on the LAN address"}`); w.Code != http.StatusCreated {
		t.Errorf("this machine on its LAN address: %d %s", w.Code, w.Body)
	}
	if got := canWrite(self); got != true {
		t.Errorf("can_write for this machine on its LAN address: %v", got)
	}

	h.AllowWrites()
	if w := request(h, lan, "POST", "/api/v1/tickets", `{"title":"From the phone"}`); w.Code != http.StatusCreated {
		t.Errorf("another device, writes allowed: %d %s", w.Code, w.Body)
	}
	if got := canWrite(lan); got != true {
		t.Errorf("can_write for another device, writes allowed: %v", got)
	}
}
