package cli

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync/atomic"
	"testing"
)

// fakeRelease is the release a test server serves.
type fakeRelease struct {
	latest                                  string
	wrongSum, noPlatform, missing, noMember bool
	archiveRequests, requests               atomic.Int32
}

// buildArchive returns a tar.gz holding diskette with the content binary and a README.md, or a zip holding diskette.exe
// and a README.md on windows.
func buildArchive(t *testing.T, binary string, noMember bool) []byte {
	t.Helper()
	var buf bytes.Buffer
	if runtime.GOOS == "windows" {
		zw := zip.NewWriter(&buf)
		for name, body := range map[string]string{"diskette.exe": binary, "README.md": "readme"} {
			if noMember && name == "diskette.exe" {
				continue
			}
			w, err := zw.Create(name)
			if err != nil {
				t.Fatal(err)
			}
			w.Write([]byte(body))
		}
		if err := zw.Close(); err != nil {
			t.Fatal(err)
		}
		return buf.Bytes()
	}
	gz := gzip.NewWriter(&buf)
	tw := tar.NewWriter(gz)
	for _, f := range []struct {
		name, body string
		mode       int64
	}{{"README.md", "readme", 0o644}, {"diskette", binary, 0o755}} {
		if noMember && f.name == "diskette" {
			continue
		}
		if err := tw.WriteHeader(&tar.Header{Name: f.name, Mode: f.mode, Size: int64(len(f.body)), Typeflag: tar.TypeReg}); err != nil {
			t.Fatal(err)
		}
		tw.Write([]byte(f.body))
	}
	if err := tw.Close(); err != nil {
		t.Fatal(err)
	}
	if err := gz.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

// serveRelease starts a server for r whose archive holds binary, and returns its URL.
func serveRelease(t *testing.T, r *fakeRelease, binary string) string {
	t.Helper()
	archive := buildArchive(t, binary, r.noMember)
	suffix := archiveSuffix(runtime.GOOS, runtime.GOARCH)
	name := "diskette_" + r.latest + suffix
	sum := sha256.Sum256(archive)
	hexSum := hex.EncodeToString(sum[:])
	if r.wrongSum {
		other := sha256.Sum256([]byte("other bytes"))
		hexSum = hex.EncodeToString(other[:])
	}
	checksums := fmt.Sprintf("%x  diskette_%s_plan9_amd64.tar.gz\n", sha256.Sum256([]byte("plan9")), r.latest)
	if !r.noPlatform {
		checksums += hexSum + "  " + name + "\n"
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		r.requests.Add(1)
		switch req.URL.Path {
		case "/latest/download/checksums.txt", "/download/v" + r.latest + "/checksums.txt":
			if r.missing {
				http.NotFound(w, req)
				return
			}
			w.Write([]byte(checksums))
		case "/download/v" + r.latest + "/" + name:
			r.archiveRequests.Add(1)
			w.Write(archive)
		default:
			http.NotFound(w, req)
		}
	}))
	t.Cleanup(srv.Close)
	return srv.URL
}

// setupUpdate makes the running diskette a file holding "old binary" in a temporary folder, as the version running, with
// the release server at url and the board registry in a second temporary folder. It returns the file's path.
func setupUpdate(t *testing.T, running, url string) string {
	t.Helper()
	oldVersion, oldURL, oldSelf, oldDB := Version, releasesURL, selfPath, boardsDBPath
	t.Cleanup(func() { Version, releasesURL, selfPath, boardsDBPath = oldVersion, oldURL, oldSelf, oldDB })
	dir := t.TempDir()
	path := filepath.Join(dir, "diskette")
	// Windows runs only a file with a program's extension.
	if runtime.GOOS == "windows" {
		path += ".exe"
	}
	if err := os.WriteFile(path, []byte("old binary"), 0o755); err != nil {
		t.Fatal(err)
	}
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", home)
	t.Setenv("AppData", home)
	Version = running
	releasesURL = url
	selfPath = func() (string, error) { return path, nil }
	boardsDBPath = func() (string, error) { return filepath.Join(home, "diskette", "diskette.sqlite"), nil }
	return path
}

// content returns the file's content.
func content(t *testing.T, path string) string {
	t.Helper()
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

// noStaged fails the test when the staged file of an update is left in the folder of path.
func noStaged(t *testing.T, path string) {
	t.Helper()
	left, err := filepath.Glob(filepath.Join(filepath.Dir(path), ".diskette.new-*"))
	if err != nil || len(left) > 0 {
		t.Errorf("a staged file is left: %v %v", left, err)
	}
}

func TestSelfUpdateReplacesTheBinary(t *testing.T) {
	t.Run("latest", func(t *testing.T) {
		r := &fakeRelease{latest: "0.2.0"}
		path := setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
		code, stdout, stderr := run(t, "self-update")
		if code != 0 || !strings.Contains(stdout, "Updated diskette 0.1.0 to 0.2.0") {
			t.Fatalf("%d %q %q", code, stdout, stderr)
		}
		if got := content(t, path); got != "new binary" {
			t.Errorf("content %q", got)
		}
		if info, err := os.Stat(path); err != nil || (runtime.GOOS != "windows" && info.Mode()&0o111 == 0) {
			t.Errorf("mode %v %v", info, err)
		}
		noStaged(t, path)
	})
	t.Run("an older version with --version", func(t *testing.T) {
		r := &fakeRelease{latest: "0.2.0"}
		path := setupUpdate(t, "0.3.0", serveRelease(t, r, "new binary"))
		code, stdout, stderr := run(t, "self-update", "--version", "0.2.0")
		if code != 0 || !strings.Contains(stdout, "Updated diskette 0.3.0 to 0.2.0") {
			t.Fatalf("%d %q %q", code, stdout, stderr)
		}
		if got := content(t, path); got != "new binary" {
			t.Errorf("content %q", got)
		}
	})
}

func TestSelfUpdateRefusesAWrongChecksum(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0", wrongSum: true}
	path := setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
	code, _, stderr := run(t, "self-update")
	if code != 1 || !strings.Contains(stderr, "error: checksum mismatch: expected ") || !strings.Contains(stderr, "hint: run diskette self-update again; the installed diskette is unchanged") {
		t.Fatalf("%d %q", code, stderr)
	}
	if got := content(t, path); got != "old binary" {
		t.Errorf("content %q", got)
	}
	noStaged(t, path)
}

func TestSelfUpdateSkipsAnEqualVersion(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0"}
	path := setupUpdate(t, "0.2.0", serveRelease(t, r, "new binary"))
	code, stdout, stderr := run(t, "self-update")
	if code != 0 || !strings.Contains(stdout, "diskette 0.2.0 is already the latest release") {
		t.Fatalf("%d %q %q", code, stdout, stderr)
	}
	code, stdout, stderr = run(t, "self-update", "--version", "v0.2.0")
	if code != 0 || !strings.Contains(stdout, "diskette 0.2.0 is already installed") {
		t.Fatalf("%d %q %q", code, stdout, stderr)
	}
	if n := r.archiveRequests.Load(); n != 0 {
		t.Errorf("archive requests %d", n)
	}
	if got := content(t, path); got != "old binary" {
		t.Errorf("content %q", got)
	}
}

func TestSelfUpdateKeepsANewerVersion(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0"}
	path := setupUpdate(t, "0.3.0-rc.1", serveRelease(t, r, "new binary"))
	code, stdout, stderr := run(t, "self-update")
	if code != 0 || !strings.Contains(stdout, "diskette 0.3.0-rc.1 is newer than the latest release 0.2.0") {
		t.Fatalf("%d %q %q", code, stdout, stderr)
	}
	if n := r.archiveRequests.Load(); n != 0 {
		t.Errorf("archive requests %d", n)
	}
	if got := content(t, path); got != "old binary" {
		t.Errorf("content %q", got)
	}
}

func TestSelfUpdateRefusesAMissingPlatform(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0", noPlatform: true}
	path := setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
	platform := runtime.GOOS + "/" + runtime.GOARCH
	code, _, stderr := run(t, "self-update")
	if code != 2 || !strings.Contains(stderr, "the latest release has no archive for "+platform) || !strings.Contains(stderr, "hint: see https://github.com/lioneil/diskette/releases") {
		t.Fatalf("%d %q", code, stderr)
	}
	code, _, stderr = run(t, "self-update", "--version", "0.2.0")
	if code != 2 || !strings.Contains(stderr, "release 0.2.0 has no archive for "+platform) {
		t.Fatalf("%d %q", code, stderr)
	}
	if got := content(t, path); got != "old binary" {
		t.Errorf("content %q", got)
	}
}

func TestSelfUpdateRefusesAMissingRelease(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0", missing: true}
	path := setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
	code, _, stderr := run(t, "self-update")
	if code != 2 || !strings.Contains(stderr, "error: no release was found") {
		t.Fatalf("%d %q", code, stderr)
	}
	code, _, stderr = run(t, "self-update", "--version", "9.9.9")
	if code != 2 || !strings.Contains(stderr, "error: release 9.9.9 was not found") {
		t.Fatalf("%d %q", code, stderr)
	}
	if got := content(t, path); got != "old binary" {
		t.Errorf("content %q", got)
	}
}

func TestSelfUpdateRefusesADevBuild(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0"}
	setupUpdate(t, "dev", serveRelease(t, r, "new binary"))
	code, _, stderr := run(t, "self-update")
	if code != 2 || !strings.Contains(stderr, "error: this diskette was built from source") || !strings.Contains(stderr, "hint: run git pull and make build in its repository") {
		t.Fatalf("%d %q", code, stderr)
	}
	if n := r.requests.Load(); n != 0 {
		t.Errorf("requests %d", n)
	}
}

func TestSelfUpdateRefusesAnArchiveWithNoBinary(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0", noMember: true}
	path := setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
	code, _, stderr := run(t, "self-update")
	if code != 1 || !strings.Contains(stderr, "error: could not install the new diskette") || !strings.Contains(stderr, "hint: the installed diskette is unchanged") {
		t.Fatalf("%d %q", code, stderr)
	}
	if got := content(t, path); got != "old binary" {
		t.Errorf("content %q", got)
	}
	noStaged(t, path)
}

func TestSelfUpdateRefusesAnInvalidVersion(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0"}
	setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
	code, _, stderr := run(t, "self-update", "--version", "latest")
	if code != 2 || !strings.Contains(stderr, "error: latest is not a release version") || !strings.Contains(stderr, "hint: give a version such as 0.2.0 or 0.2.0-rc.1") {
		t.Fatalf("%d %q", code, stderr)
	}
	if n := r.requests.Load(); n != 0 {
		t.Errorf("requests %d", n)
	}
}
