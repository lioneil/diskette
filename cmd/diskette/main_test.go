package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"testing"

	"github.com/rogpeppe/go-internal/testscript"

	"github.com/lioneil/diskette/internal/cli"
)

func TestMain(m *testing.M) {
	testscript.Main(m, map[string]func(){
		"diskette": func() { os.Exit(cli.Execute(os.Args[1:], os.Stdin, os.Stdout, os.Stderr)) },
	})
}

func TestScripts(t *testing.T) {
	testscript.Run(t, testscript.Params{Dir: "testdata"})
}

func TestParallelCreatesMintDistinctCodes(t *testing.T) {
	bin := filepath.Join(t.TempDir(), "diskette")
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	if out, err := exec.Command("go", "build", "-o", bin, ".").CombinedOutput(); err != nil {
		t.Fatalf("build: %v\n%s", err, out)
	}
	dir := t.TempDir()
	run := func(args ...string) (string, error) {
		cmd := exec.Command(bin, args...)
		cmd.Dir = dir
		out, err := cmd.CombinedOutput()
		return string(out), err
	}
	if out, err := run("init", "--key", "ABC"); err != nil {
		t.Fatalf("init: %v\n%s", err, out)
	}

	// Windows starts a process slowly, so twenty at once outlast the lock's five second wait on a CI runner.
	n := 20
	if runtime.GOOS == "windows" {
		n = 6
	}
	codes, errs := make([]string, n), make([]error, n)
	var wg sync.WaitGroup
	for i := range n {
		wg.Add(1)
		go func() {
			defer wg.Done()
			out, err := run("new", fmt.Sprintf("Ticket %d", i))
			codes[i], _, _ = strings.Cut(out, "\t")
			if err != nil {
				errs[i] = fmt.Errorf("%v: %s", err, out)
			}
		}()
	}
	wg.Wait()

	seen := map[string]bool{}
	for i, code := range codes {
		if errs[i] != nil {
			t.Fatalf("new %d: %v", i, errs[i])
		}
		if seen[code] {
			t.Errorf("code %s minted twice", code)
		}
		seen[code] = true
	}
	if seq, _ := os.ReadFile(filepath.Join(dir, ".diskette", "sequence")); strings.TrimSpace(string(seq)) != strconv.Itoa(n) {
		t.Errorf("sequence %q", seq)
	}
}
