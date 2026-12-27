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
	"os/exec"
	"path/filepath"
	"reflect"
	"regexp"
	"slices"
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

// TestCreateReturnsTheWarning checks that a ticket whose code is not reserved on the remote reaches the API with its
// warning. The project is in a git repository whose sequence.remote is nowhere, which the repository does not have.
func TestCreateReturnsTheWarning(t *testing.T) {
	dir := t.TempDir()
	cmd := exec.Command("git", "init", "-q")
	cmd.Dir = dir
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git init: %v\n%s", err, out)
	}
	cfg, err := config.Init(dir, "ABC", "Shop")
	if err != nil {
		t.Fatal(err)
	}
	cfg.Team = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}
	cfg.Sequence.Remote = "nowhere"
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	svc.MachineUser = func() (string, string) { return "", "" }
	t.Cleanup(func() { svc.Close() })
	h := httpserver.New(svc, fstest.MapFS{})

	w := request(h, local, "POST", "/api/v1/tickets", `{"title":"First"}`)
	made, _ := decode(t, w.Body.Bytes()).(map[string]any)
	if warning, _ := made["warning"].(string); w.Code != http.StatusCreated || made["code"] != "ABC-0001" || !strings.Contains(warning, "is not reserved on nowhere") {
		t.Errorf("create: %d %s", w.Code, w.Body)
	}
}

func TestACreateTakesAKeyOfTheProject(t *testing.T) {
	_, h := openKeys(t, fstest.MapFS{}, "ABC", "DEF")
	for _, c := range []struct {
		body, code string
	}{
		{`{"title":"Second","key":"DEF"}`, "DEF-0001"},
		{`{"title":"Default","key":""}`, "ABC-0001"},
		{`{"title":"Left out"}`, "ABC-0002"},
	} {
		w := request(h, local, "POST", "/api/v1/tickets", c.body)
		if made, _ := decode(t, w.Body.Bytes()).(map[string]any); w.Code != http.StatusCreated || made["code"] != c.code {
			t.Errorf("%s: %d %s", c.body, w.Code, w.Body)
		}
	}
	w := request(h, local, "POST", "/api/v1/tickets", `{"title":"Stray","key":"XYZ"}`)
	var got struct {
		Error struct{ Code, Message string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if w.Code != http.StatusUnprocessableEntity || got.Error.Code != "validation" || got.Error.Message != "XYZ is not a key of this project" {
		t.Errorf("unknown key: %d %s", w.Code, w.Body)
	}
}

func TestBadWritesAreRefusedWithTheirStatus(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One"}); err != nil {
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
		{"POST", "/api/v1/tickets", "", 400, `{"error":{"code":"validation","message":"request body is required"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Hihg"}`, 422, `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Lowest"}`, 422, `{"error":{"code":"validation","message":"priority \"Lowest\" is not valid","hint":"use Trivial"}}`},
		{"POST", "/api/v1/tickets", `{"title":"E","type":"epic","sprint":"SPRINT-0001"}`, 422, `{"error":{"code":"validation","message":"an epic cannot join a sprint","hint":"put its tickets in the sprint instead"}}`},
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
	svc.MachineUser = func() (string, string) { return "", "" }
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
var stamps = regexp.MustCompile(`(?m)^(created|updated|resolved|closed): .*\n`)

// files reads every file under dir's docs/dev by its path from there, without the time stamps.
func files(t *testing.T, dir string) map[string]string {
	t.Helper()
	out := map[string]string{}
	root := filepath.Join(dir, "docs", "dev")
	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		// A history file names its time and whether the board or the command made the change, which always differ.
		if err == nil && d.IsDir() && d.Name() == "history" {
			return fs.SkipDir
		}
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
		for _, key := range []string{"created", "updated", "resolved", "closed", "hash"} {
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
		{"PATCH", "/api/v1/tickets/ABC-0001", `{"position":0,"expected_hash":"HASH"}`, 200, []string{"edit", "ABC-0001", "--position", "0", "--json"}, true},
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

func TestTheMoveRoutePlacesATicket(t *testing.T) {
	svc, h, served, here := twins(t)
	for _, title := range []string{"A", "B", "C"} {
		if _, err := svc.Create(domain.NewTicket{Title: title, Column: "todo"}); err != nil {
			t.Fatal(err)
		}
		if code := cli.Execute([]string{"new", title, "--column", "todo"}, strings.NewReader(""), io.Discard, io.Discard); code != 0 {
			t.Fatalf("new exit %d", code)
		}
	}
	w := request(h, local, "POST", "/api/v1/tickets/ABC-0003/move", `{"column":"todo","position":0}`)
	var errOut bytes.Buffer
	if code := cli.Execute([]string{"move", "ABC-0003", "todo", "--index", "0"}, strings.NewReader(""), io.Discard, &errOut); code != 0 || w.Code != 200 {
		t.Fatalf("move: %d %s\ncli exit %d %s", w.Code, w.Body, code, errOut.String())
	}
	if api, cmd := files(t, served), files(t, here); !reflect.DeepEqual(api, cmd) {
		t.Errorf("the route left the files\n%v\nthe command left\n%v", api, cmd)
	}
}

func TestAPositionAnswers422WhenInvalid(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	ticket, err := svc.Create(domain.NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"position":-1,"expected_hash":"`+ticket.Hash+`"}`)
	if want := `{"error":{"code":"validation","message":"position must be zero or more"}}` + "\n"; w.Code != 422 || w.Body.String() != want {
		t.Errorf("%d %s", w.Code, w.Body)
	}
}

func TestTheMoveRouteRefusesAnEpicWithTickets(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	epic, err := svc.Create(domain.NewTicket{Title: "Checkout", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Create(domain.NewTicket{Title: "Card form", Parent: epic.Code}); err != nil {
		t.Fatal(err)
	}
	w := request(h, local, "POST", "/api/v1/tickets/ABC-0001/move", `{"column":"todo"}`)
	if want := `{"error":{"code":"validation","message":"ABC-0001 follows its tickets","hint":"move its tickets instead"}}` + "\n"; w.Code != 422 || w.Body.String() != want {
		t.Errorf("%d %s", w.Code, w.Body)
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

func TestSprintWritesChangeTheFilesAsTheCLIDoes(t *testing.T) {
	svc, h, served, here := twins(t)
	for _, c := range []struct {
		method, target, body string
		status               int
		args                 []string
	}{
		{"POST", "/api/v1/sprints", `{"name":"Checkout polish","goal":"Ship checkout.","start":"2026-11-02","end":"2026-11-13"}`, 201, []string{"sprint", "new", "Checkout polish", "--goal", "Ship checkout.", "--start", "2026-11-02", "--end", "2026-11-13", "--json"}},
		{"POST", "/api/v1/sprints", `{"name":"Next up"}`, 201, []string{"sprint", "new", "Next up", "--json"}},
		{"POST", "/api/v1/tickets", `{"title":"Cache the config","points":3,"sprint":"SPRINT-0001"}`, 201, []string{"new", "Cache the config", "--points", "3", "--sprint", "SPRINT-0001", "--json"}},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"Checkout and cart","goal":"Ship checkout and cart.","end":"2026-11-16","expected_hash":"HASH"}`, 200, []string{"sprint", "edit", "SPRINT-0001", "--name", "Checkout and cart", "--goal", "Ship checkout and cart.", "--end", "2026-11-16", "--json"}},
		{"POST", "/api/v1/sprints/SPRINT-0001/start", "", 200, []string{"sprint", "start", "SPRINT-0001", "--json"}},
		{"POST", "/api/v1/sprints/current/complete", "", 200, []string{"sprint", "complete", "current", "--json"}},
	} {
		body := c.body
		if strings.Contains(body, "HASH") {
			sprint, err := svc.Sprint("SPRINT-0001")
			if err != nil {
				t.Fatal(err)
			}
			body = strings.ReplaceAll(body, "HASH", sprint.Hash)
		}
		w := request(h, local, c.method, c.target, body)
		var out, errOut bytes.Buffer
		if code := cli.Execute(c.args, strings.NewReader(""), &out, &errOut); code != 0 || w.Code != c.status {
			t.Fatalf("%s %s: %d %s\ncli exit %d %s", c.method, c.target, w.Code, w.Body, code, errOut.String())
		}
		if !reflect.DeepEqual(unstamped(t, w.Body.Bytes()), unstamped(t, out.Bytes())) {
			t.Errorf("%s %s answered\n%s\nthe command printed\n%s", c.method, c.target, w.Body, out.String())
		}
		if api, cmd := files(t, served), files(t, here); !reflect.DeepEqual(api, cmd) {
			t.Errorf("%s %s left the files\n%v\nthe command left\n%v", c.method, c.target, api, cmd)
		}
	}
	closed, err := svc.Sprint("SPRINT-0001")
	if err != nil || len(closed.Completed) != 0 || len(closed.Moved) != 1 || closed.Moved[0].To != "SPRINT-0002" {
		t.Errorf("the completed sprint %+v %v", closed, err)
	}
}

func TestASprintWriteIsRefusedWithItsStatus(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	for _, name := range []string{"One", "Two"} {
		if _, err := svc.NewSprint(domain.SprintInput{Name: name, Start: "2026-11-02", End: "2026-11-13"}); err != nil {
			t.Fatal(err)
		}
	}
	type refusal struct {
		method, target, body string
		status               int
		want                 string
	}
	run := func(rows []refusal) {
		t.Helper()
		for _, c := range rows {
			if strings.Contains(c.body, "HASH") {
				sprint, err := svc.Sprint("SPRINT-0001")
				if err != nil {
					t.Fatal(err)
				}
				c.body = strings.ReplaceAll(c.body, "HASH", sprint.Hash)
			}
			w := request(h, local, c.method, c.target, c.body)
			if w.Code != c.status || w.Body.String() != c.want+"\n" {
				t.Errorf("%s %s %.50s: %d %s", c.method, c.target, c.body, w.Code, w.Body)
			}
		}
	}
	missingHash := `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}`
	run([]refusal{
		{"POST", "/api/v1/sprints", `{"name":""}`, 422, `{"error":{"code":"validation","message":"sprint name is required"}}`},
		{"POST", "/api/v1/sprints", `{"name":"A","start":"soon"}`, 422, `{"error":{"code":"validation","message":"start \"soon\" is not a YYYY-MM-DD date"}}`},
		{"POST", "/api/v1/sprints", `{"name":"A","start":"2026-11-16","end":"2026-11-01"}`, 422, `{"error":{"code":"validation","message":"end 2026-11-01 is before start 2026-11-16"}}`},
		{"POST", "/api/v1/sprints", `{"name":"A","colour":"red"}`, 400, `{"error":{"code":"validation","message":"unknown field \"colour\""}}`},
		{"PATCH", "/api/v1/sprints/nope", `{"name":"A","expected_hash":"x"}`, 404, `{"error":{"code":"not_found","message":"no sprint nope","hint":"run diskette sprint list"}}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"A"}`, 428, missingHash},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"A","expected_hash":""}`, 428, missingHash},
		{"POST", "/api/v1/sprints/SPRINT-0001/complete", "", 422, `{"error":{"code":"validation","message":"SPRINT-0001 is not active","hint":"only the active sprint can be completed"}}`},
		{"POST", "/api/v1/sprints/current/start", "", 422, `{"error":{"code":"validation","message":"no active sprint","hint":"run diskette sprint start SPRINT"}}`},
	})

	if _, err := svc.StartSprint("SPRINT-0001"); err != nil {
		t.Fatal(err)
	}
	run([]refusal{
		{"POST", "/api/v1/sprints/SPRINT-0002/start", "", 422, `{"error":{"code":"validation","message":"SPRINT-0001 is active","hint":"run diskette sprint complete SPRINT-0001"}}`},
		{"POST", "/api/v1/sprints/SPRINT-0001/start", "", 422, `{"error":{"code":"validation","message":"SPRINT-0001 is active","hint":"only a planned sprint can start"}}`},
		{"POST", "/api/v1/sprints/SPRINT-0002/complete", "", 422, `{"error":{"code":"validation","message":"SPRINT-0002 is not active","hint":"only the active sprint can be completed"}}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"start":"2999-01-01","end":"2999-01-31","expected_hash":"HASH"}`, 422, `{"error":{"code":"validation","message":"start 2999-01-01 is after today","hint":"an active sprint has already started"}}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"end":"","expected_hash":"HASH"}`, 422, `{"error":{"code":"validation","message":"end date is required for an active sprint"}}`},
	})

	if _, err := svc.CompleteSprint("SPRINT-0001"); err != nil {
		t.Fatal(err)
	}
	run([]refusal{
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"end":"2026-11-30","expected_hash":"HASH"}`, 422, `{"error":{"code":"validation","message":"SPRINT-0001 is closed","hint":"a closed sprint keeps its dates"}}`},
	})
}

func TestAStaleSprintEditGetsTheCurrentFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	sprint, err := svc.NewSprint(domain.SprintInput{Name: "Checkout polish", Goal: "Ship checkout."})
	if err != nil {
		t.Fatal(err)
	}
	goal := "Ship checkout and cart."
	if _, err := svc.EditSprint(sprint.Code, domain.SprintEdit{Goal: &goal}); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(sprint.Path)))
	if err != nil {
		t.Fatal(err)
	}
	current := store.HashBytes(data)

	w := request(h, local, "PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"Checkout and cart","expected_hash":"`+sprint.Hash+`"}`)
	var got struct {
		Error struct{ Code, Message, Hint, Hash, Content string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	e := got.Error
	if w.Code != http.StatusConflict || e.Code != "conflict" || e.Message != "SPRINT-0001 changed since it was read" || e.Hint != "its current hash is "+current || e.Hash != current || e.Content != string(data) {
		t.Fatalf("stale: %d %s", w.Code, w.Body)
	}

	// No sprint is active, so current names none.
	w = request(h, local, "PATCH", "/api/v1/sprints/current", `{"name":"Checkout and cart","expected_hash":"`+e.Hash+`"}`)
	if w.Code != http.StatusUnprocessableEntity {
		t.Errorf("current with no active sprint: %d %s", w.Code, w.Body)
	}

	// Keep mine: the same edit again with the hash the conflict returned.
	w = request(h, local, "PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"Checkout and cart","expected_hash":"`+e.Hash+`"}`)
	if saved, _ := decode(t, w.Body.Bytes()).(map[string]any); w.Code != http.StatusOK || saved["name"] != "Checkout and cart" || saved["goal"] != goal {
		t.Errorf("keep mine: %d %s", w.Code, w.Body)
	}
}

func TestOnlyThisMachineWritesSprintsUntilWritesAreAllowed(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One"}); err != nil {
		t.Fatal(err)
	}
	h.AllowHosts("192.168.1.20")
	forbidden := `{"error":{"code":"forbidden","message":"only the machine serving this board can change its tickets","hint":"restart diskette serve with --allow-writes"}}` + "\n"
	for _, c := range []struct{ method, target, body string }{
		{"POST", "/api/v1/sprints", `{"name":"From the phone"}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"From the phone","expected_hash":"x"}`},
		{"POST", "/api/v1/sprints/SPRINT-0001/start", ""},
		{"POST", "/api/v1/sprints/SPRINT-0001/complete", ""},
	} {
		if w := request(h, lan, c.method, c.target, c.body); w.Code != http.StatusForbidden || w.Body.String() != forbidden {
			t.Errorf("%s %s from another device: %d %s", c.method, c.target, w.Code, w.Body)
		}
	}
	for _, target := range []string{"/api/v1/sprints", "/api/v1/sprints/SPRINT-0001"} {
		if w := request(h, lan, "GET", target, ""); w.Code != http.StatusOK {
			t.Errorf("GET %s from another device: %d %s", target, w.Code, w.Body)
		}
	}
	if all, err := svc.Sprints(); err != nil || len(all) != 1 || all[0].Name != "One" || all[0].State != "planned" {
		t.Errorf("a refused write changed a sprint: %+v %v", all, err)
	}

	h.AllowWrites()
	if w := request(h, lan, "POST", "/api/v1/sprints/SPRINT-0001/start", ""); w.Code != http.StatusOK {
		t.Errorf("another device, writes allowed: %d %s", w.Code, w.Body)
	}
}

func TestASprintWriteIsAnnouncedBeforeItIsAnswered(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One", Start: "2026-11-02", End: "2026-11-13"}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config", Sprint: "SPRINT-0001"}); err != nil {
		t.Fatal(err)
	}
	ts := httptest.NewServer(h)
	defer ts.Close()
	client := &http.Client{Timeout: 10 * time.Second}

	// The first request records what the files hold, so only later changes are announced.
	first, err := client.Get(ts.URL + "/api/v1/meta")
	if err != nil {
		t.Fatal(err)
	}
	first.Body.Close()
	stream, err := client.Get(ts.URL + "/api/v1/events")
	if err != nil {
		t.Fatal(err)
	}
	defer stream.Body.Close()
	lines := make(chan string, 16)
	go func() {
		reader := bufio.NewReader(stream.Body)
		for {
			line, err := reader.ReadString('\n')
			if err != nil {
				close(lines)
				return
			}
			lines <- strings.TrimSuffix(line, "\n")
		}
	}()

	// send makes a write and decodes its answer. The pause keeps two writes out of one clock tick, which would leave a
	// file's fingerprint unchanged.
	send := func(method, target, body string) map[string]any {
		t.Helper()
		time.Sleep(20 * time.Millisecond)
		req, err := http.NewRequest(method, ts.URL+target, strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set("Content-Type", "application/json")
		res, err := client.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		data, err := io.ReadAll(res.Body)
		res.Body.Close()
		if err != nil || res.StatusCode >= 300 {
			t.Fatalf("%s %s: %d %s %v", method, target, res.StatusCode, data, err)
		}
		answer, _ := decode(t, data).(map[string]any)
		return answer
	}
	// await waits for one event line that starts with each prefix, in any order.
	await := func(prefixes ...string) {
		t.Helper()
		deadline := time.After(time.Second)
		for len(prefixes) > 0 {
			select {
			case line := <-lines:
				for i, prefix := range prefixes {
					if strings.HasPrefix(line, prefix) {
						prefixes = slices.Delete(prefixes, i, i+1)
						break
					}
				}
			case <-deadline:
				t.Fatalf("no event for %q", prefixes)
			}
		}
	}

	two := send("POST", "/api/v1/sprints", `{"name":"Two"}`)
	await(`data: {"kind":"added","code":"SPRINT-0002","hash":""}`)
	send("PATCH", "/api/v1/sprints/SPRINT-0002", `{"goal":"Next.","expected_hash":"`+two["hash"].(string)+`"}`)
	await(`data: {"kind":"updated","code":"SPRINT-0002","hash":""}`)
	send("POST", "/api/v1/sprints/SPRINT-0001/start", "")
	await(`data: {"kind":"updated","code":"SPRINT-0001","hash":""}`)
	send("POST", "/api/v1/sprints/SPRINT-0001/complete", "")
	await(`data: {"kind":"updated","code":"SPRINT-0001","hash":""}`, `data: {"kind":"updated","code":"ABC-0001","hash":"`)
}

func TestAnEditClearsThePointsOnlyWhenTheyAreNull(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	five := 5
	ticket, err := svc.Create(domain.NewTicket{Title: "Cache the config", Points: &five})
	if err != nil {
		t.Fatal(err)
	}
	w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Renamed","expected_hash":"`+ticket.Hash+`"}`)
	renamed, _ := decode(t, w.Body.Bytes()).(map[string]any)
	if w.Code != http.StatusOK || renamed["points"] != float64(5) {
		t.Fatalf("absent points: %d %s", w.Code, w.Body)
	}
	hash, _ := renamed["hash"].(string)
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"points":"x","expected_hash":"`+hash+`"}`)
	if w.Code != http.StatusBadRequest {
		t.Errorf("text points: %d %s", w.Code, w.Body)
	}
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"points":null,"expected_hash":"`+hash+`"}`)
	cleared, _ := decode(t, w.Body.Bytes()).(map[string]any)
	if _, has := cleared["points"]; w.Code != http.StatusOK || has {
		t.Errorf("null points: %d %s", w.Code, w.Body)
	}
	hash, _ = cleared["hash"].(string)
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"points":0,"expected_hash":"`+hash+`"}`)
	zero, _ := decode(t, w.Body.Bytes()).(map[string]any)
	if w.Code != http.StatusOK || zero["points"] != float64(0) {
		t.Errorf("zero points: %d %s", w.Code, w.Body)
	}
	hash, _ = zero["hash"].(string)
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"points":8,"expected_hash":"`+hash+`"}`)
	eight, _ := decode(t, w.Body.Bytes()).(map[string]any)
	if w.Code != http.StatusOK || eight["points"] != float64(8) {
		t.Errorf("eight points: %d %s", w.Code, w.Body)
	}
}

func TestACreateTakesAParentEpic(t *testing.T) {
	_, h, served, here := twins(t)
	for _, c := range []struct {
		body string
		args []string
	}{
		{`{"title":"Checkout","type":"epic"}`, []string{"new", "Checkout", "--type", "epic", "--json"}},
		{`{"title":"Cart totals","parent":"ABC-0001"}`, []string{"new", "Cart totals", "--parent", "ABC-0001", "--json"}},
	} {
		w := request(h, local, "POST", "/api/v1/tickets", c.body)
		var out, errOut bytes.Buffer
		if code := cli.Execute(c.args, strings.NewReader(""), &out, &errOut); code != 0 || w.Code != http.StatusCreated {
			t.Fatalf("POST %s: %d %s\ncli exit %d %s", c.body, w.Code, w.Body, code, errOut.String())
		}
		if !reflect.DeepEqual(unstamped(t, w.Body.Bytes()), unstamped(t, out.Bytes())) {
			t.Errorf("POST %s answered\n%s\nthe command printed\n%s", c.body, w.Body, out.String())
		}
	}
	if api, cmd := files(t, served), files(t, here); !reflect.DeepEqual(api, cmd) {
		t.Errorf("the route left the files\n%v\nthe command left\n%v", api, cmd)
	}
	created := request(h, local, "GET", "/api/v1/tickets/ABC-0002", "")
	if got, _ := decode(t, created.Body.Bytes()).(map[string]any)["parent"]; got != "ABC-0001" {
		t.Errorf("the ticket's parent is %v, want ABC-0001", got)
	}

	for _, c := range []struct{ body, message string }{
		{`{"title":"A","parent":"ABC-0099"}`, "parent ABC-0099 does not exist"},
		{`{"title":"A","parent":"ABC-0002"}`, "ABC-0002 is a feature, and only an epic can be a parent"},
		{`{"title":"E","type":"epic","parent":"ABC-0001"}`, "an epic cannot have a parent"},
		{`{"title":"E","type":"epic","parent":"ABC-0099"}`, "an epic cannot have a parent"},
	} {
		before := files(t, served)
		w := request(h, local, "POST", "/api/v1/tickets", c.body)
		if w.Code != http.StatusUnprocessableEntity {
			t.Errorf("POST %s answered %d %s, want 422", c.body, w.Code, w.Body)
			continue
		}
		fail, _ := decode(t, w.Body.Bytes()).(map[string]any)["error"].(map[string]any)
		if fail["message"] != c.message {
			t.Errorf("POST %s refused with %q, want %q", c.body, fail["message"], c.message)
		}
		if after := files(t, served); !reflect.DeepEqual(before, after) {
			t.Errorf("POST %s changed the files\n%v\nto\n%v", c.body, before, after)
		}
	}

	w := request(h, local, "POST", "/api/v1/tickets", `{"title":"B","parent":""}`)
	if w.Code != http.StatusCreated {
		t.Fatalf("an empty parent answered %d %s", w.Code, w.Body)
	}
	if got := decode(t, w.Body.Bytes()).(map[string]any)["parent"]; got != nil && got != "" {
		t.Errorf("an empty parent made the parent %v", got)
	}
}

func TestSettingsTurnsSprintsOff(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	w := request(h, local, "PATCH", "/api/v1/settings", `{"sprints":false}`)
	if on, err := config.ReadSprints(svc.Config().Dir); w.Code != http.StatusOK || w.Body.String() != `{"sprints":false}`+"\n" || err != nil || on {
		t.Fatalf("off: %d %s file %v %v", w.Code, w.Body, on, err)
	}
	w = request(h, local, "PATCH", "/api/v1/settings", `{}`)
	if w.Code != http.StatusOK || w.Body.String() != `{"sprints":false}`+"\n" {
		t.Errorf("empty: %d %s", w.Code, w.Body)
	}
	for _, body := range []string{`{"sprints":"no"}`, `[]`, `{"sprint":false}`} {
		w := request(h, local, "PATCH", "/api/v1/settings", body)
		var got struct{ Error struct{ Code string } }
		if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil || w.Code != http.StatusBadRequest || got.Error.Code != "validation" {
			t.Errorf("%s: %d %s", body, w.Code, w.Body)
		}
	}
	if on, _ := config.ReadSprints(svc.Config().Dir); on {
		t.Errorf("a refused body turned sprints on")
	}
}

func TestSettingsIsRefusedFromAnotherDevice(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	h.AllowHosts("192.168.1.20")
	path := filepath.Join(svc.Config().Dir, config.File)
	before, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	w := request(h, lan, "PATCH", "/api/v1/settings", `{"sprints":false}`)
	after, _ := os.ReadFile(path)
	if w.Code != http.StatusForbidden || string(before) != string(after) {
		t.Errorf("%d %s, file changed %v", w.Code, w.Body, string(before) != string(after))
	}
}
