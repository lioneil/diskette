package cli

import (
	"encoding/json"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"time"
)

// TestUpBoardsDown runs the built binary as separate processes: up starts a board that outlives the command, boards
// lists it, and down stops it and clears its row.
func TestUpBoardsDown(t *testing.T) {
	project := t.TempDir()
	config := t.TempDir()
	env := append(os.Environ(), "XDG_CONFIG_HOME="+config, "AppData="+config, "HOME="+config)

	run := func(args ...string) (string, error) {
		cmd := exec.Command(testBinary, args...)
		cmd.Dir = project
		cmd.Env = env
		out, err := cmd.CombinedOutput()
		return string(out), err
	}
	// logs is what the boards wrote to their log files, to explain a failure.
	logs := func() string {
		var all strings.Builder
		filepath.WalkDir(config, func(path string, d fs.DirEntry, err error) error {
			if err == nil && !d.IsDir() && filepath.Ext(path) == ".log" {
				data, _ := os.ReadFile(path)
				all.WriteString("log " + path + ":\n" + string(data))
			}
			return nil
		})
		return all.String()
	}
	step := func(name string, args ...string) string {
		t.Helper()
		out, err := run(args...)
		if err != nil {
			t.Fatalf("%s: diskette %s failed: %v\n%s\n%s", name, strings.Join(args, " "), err, out, logs())
		}
		return out
	}

	step("init", "init", "--key", "UP", "--name", "Up")
	t.Cleanup(func() { run("down", "--all") })

	out := step("up", "up", "--no-tray", "--port", "0")
	if !strings.Contains(out, "serving Up at http://localhost:") {
		t.Fatalf("up: no serving line in the output:\n%s", out)
	}
	url := regexp.MustCompile(`http://localhost:\d+`).FindString(out)
	if url == "" {
		t.Fatalf("up: no address in the output:\n%s", out)
	}

	out = step("boards", "boards", "--json")
	var boards []map[string]any
	if err := json.Unmarshal([]byte(out), &boards); err != nil {
		t.Fatalf("boards: not JSON: %v\n%s", err, out)
	}
	if len(boards) != 1 {
		t.Fatalf("boards: want 1 board, got %d:\n%s", len(boards), out)
	}
	want, err := filepath.EvalSymlinks(project)
	if err != nil {
		t.Fatal(err)
	}
	got, err := filepath.EvalSymlinks(boards[0]["folder"].(string))
	if err != nil {
		t.Fatalf("boards: folder does not resolve: %v\n%s", err, out)
	}
	if got != want {
		t.Errorf("boards: folder = %q, want %q\n%s", got, want, out)
	}
	if boards[0]["key"] != "UP" {
		t.Errorf("boards: key = %v, want UP\n%s", boards[0]["key"], out)
	}
	if _, ok := boards[0]["secret"]; ok {
		t.Errorf("boards: the output holds a secret:\n%s", out)
	}
	// A board that outlives its terminal leads a session of its own, which a child of up does only when up detached it.
	pid := int(boards[0]["pid"].(float64))
	if !leadsOwnSession(pid) {
		t.Errorf("boards: process %d does not lead a session of its own, so closing the terminal would stop it", pid)
	}

	client := &http.Client{Timeout: 2 * time.Second}
	resp, err := client.Get(url + "/api/v1/meta")
	if err != nil {
		t.Fatalf("meta: the board does not answer after up exited: %v", err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("meta: status %d, want 200", resp.StatusCode)
	}

	began := time.Now()
	out = step("down", "down")
	if !strings.Contains(out, "stopped Up") {
		t.Fatalf("down: no stopped line in the output:\n%s", out)
	}
	// down kills a board that has not stopped after downWait, so a slower down means the shutdown request did nothing.
	if took := time.Since(began); took >= downWait {
		t.Errorf("down: took %v, so the board stopped by being killed and not by the shutdown request\n%s", took, logs())
	}
	// Wait for the process to exit, so the folder holding its database can be removed.
	for end := time.Now().Add(10 * time.Second); running(pid) && time.Now().Before(end); {
		time.Sleep(50 * time.Millisecond)
	}

	out = step("boards after down", "boards", "--json")
	if strings.TrimSpace(out) != "[]" {
		t.Fatalf("boards after down: want [], got:\n%s", out)
	}
	if resp, err := client.Get(url + "/api/v1/meta"); err == nil {
		resp.Body.Close()
		t.Fatalf("meta after down: the board still answers with status %d", resp.StatusCode)
	}
}
