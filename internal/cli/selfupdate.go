package cli

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github.com/spf13/cobra"
	"golang.org/x/mod/semver"

	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/lock"
)

// releasesPage is the project's releases page, which the hints of a missing release point to.
const releasesPage = "https://github.com/lioneil/diskette/releases"

// releasesURL is the base of the release downloads. A test points it at a local server.
var releasesURL = releasesPage

// selfPath is the path of the running diskette with links resolved. A test points it at a copy in a temporary folder.
var selfPath = func() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	return filepath.EvalSymlinks(exe)
}

// updateResponseWait is how long a request waits for the server's response.
const updateResponseWait = 30 * time.Second

// release is this platform's archive of one release: its version, the archive's file name and its SHA-256 in hex.
type release struct {
	version, archive, sum string
}

// errNoRelease is the error fetch returns for an HTTP 404.
var errNoRelease = errors.New("not found")

// rollbackError is the error of a swap whose last rename failed and whose rollback failed too, so the binary is missing
// and the old one is left at aside.
type rollbackError struct {
	aside string
	err   error
}

func (e *rollbackError) Error() string { return e.err.Error() }
func (e *rollbackError) Unwrap() error { return e.err }

// Download caps: checksums.txt is a few KiB, an archive a few MiB.
const (
	maxChecksumsSize = 1 << 20
	maxArchiveSize   = 512 << 20
)

// updateTimeout is how long a whole request, body included, may take.
const updateTimeout = 10 * time.Minute

// validRelease reports whether version, without its leading v, is a release version such as 0.2.0 or 0.2.0-rc.1.
func validRelease(version string) bool {
	core, _, _ := strings.Cut(version, "-")
	return semver.IsValid("v"+version) && strings.Count(core, ".") == 2
}

// selfUpdateCmd is diskette self-update [--version V].
func (a *app) selfUpdateCmd() *cobra.Command {
	var requested string
	c := &cobra.Command{
		Use:     "self-update",
		Short:   "Replace diskette with the latest release",
		Example: examples("diskette self-update", "diskette self-update --version 0.1.0"),
		Long:    "Installs the latest release of diskette, or the release --version names (older ones and release candidates included), at the path it runs from. It checks the archive's SHA-256 against the release's checksums.txt, and refuses a source build, a folder it cannot write to and a bad download with the installed diskette left as it was. Running boards and the tray keep the old version until they restart.",
		Args:    args(0, "self-update [--version V]"),
		RunE: func(_ *cobra.Command, _ []string) error {
			return a.selfUpdate(strings.TrimPrefix(requested, "v"))
		},
	}
	c.Flags().StringVar(&requested, "version", "", "install this version, such as 0.3.0-rc.1, in place of the latest release")
	return c
}

// selfUpdate runs the update steps for the version requested, or the latest release when requested is empty.
func (a *app) selfUpdate(requested string) error {
	if requested != "" && !validRelease(requested) {
		return fail.New(fail.Validation, requested+" is not a release version", "give a version such as 0.2.0 or 0.2.0-rc.1")
	}
	if Version == "dev" {
		return fail.New(fail.Validation, "this diskette was built from source", "run git pull and make build in its repository")
	}
	path, err := selfPath()
	if err != nil {
		return fail.New(fail.Internal, "could not find the diskette program: "+err.Error(), "run diskette self-update from the installed diskette")
	}
	dir := filepath.Dir(path)
	if err := writableFolder(dir); err != nil {
		return fail.New(fail.Validation, "cannot write to "+dir, "run diskette self-update as a user who can write to "+dir+", or install again with install.sh and DISKETTE_INSTALL_DIR")
	}

	client := newUpdateClient()
	sumsURL := releasesURL + "/latest/download/checksums.txt"
	if requested != "" {
		sumsURL = releasesURL + "/download/v" + requested + "/checksums.txt"
	}
	sums, err := fetch(client, sumsURL, maxChecksumsSize)
	if err != nil {
		return fetchError(err, requested)
	}
	rel, ok := findRelease(sums, runtime.GOOS, runtime.GOARCH)
	if !ok {
		message := "the latest release has no archive for " + runtime.GOOS + "/" + runtime.GOARCH
		if requested != "" {
			message = "release " + requested + " has no archive for " + runtime.GOOS + "/" + runtime.GOARCH
		}
		return fail.New(fail.NotFound, message, "see "+releasesPage)
	}

	switch cmp := semver.Compare("v"+Version, "v"+rel.version); {
	case cmp == 0:
		if requested != "" {
			a.info("diskette " + Version + " is already installed")
		} else {
			a.info("diskette " + Version + " is already the latest release")
		}
		return nil
	case cmp > 0 && requested == "":
		a.info("diskette " + Version + " is newer than the latest release " + rel.version)
		return nil
	}

	a.info("Downloading diskette " + rel.version + " for " + runtime.GOOS + "/" + runtime.GOARCH)
	data, err := fetch(client, releasesURL+"/download/v"+rel.version+"/"+rel.archive, maxArchiveSize)
	if err != nil {
		return fetchError(err, rel.version)
	}
	if err := verifyArchive(data, rel.sum); err != nil {
		return fail.New(fail.Internal, err.Error(), "run diskette self-update again; the installed diskette is unchanged")
	}

	stagedFile, err := os.CreateTemp(dir, ".diskette.new-*")
	if err != nil {
		return fail.New(fail.Internal, "could not install the new diskette: "+err.Error(), "the installed diskette is unchanged")
	}
	staged := stagedFile.Name()
	defer os.Remove(staged)
	if err := stagedFile.Close(); err != nil {
		return fail.New(fail.Internal, "could not install the new diskette: "+err.Error(), "the installed diskette is unchanged")
	}
	if err := unpackBinary(data, runtime.GOOS, staged); err != nil {
		return fail.New(fail.Internal, "could not install the new diskette: "+err.Error(), "the installed diskette is unchanged")
	}
	if err := swapBinary(staged, path); err != nil {
		var lost *rollbackError
		if errors.As(err, &lost) {
			return fail.New(fail.Internal, "could not install the new diskette: "+err.Error(), "rename "+lost.aside+" back to "+path+", or install again with install.ps1")
		}
		return fail.New(fail.Internal, "could not install the new diskette: "+err.Error(), "the installed diskette is unchanged")
	}

	message := "Updated diskette " + Version + " to " + rel.version
	if oldVersionRuns() {
		a.infoHint(message, "running boards and the tray keep diskette "+Version+" until they restart")
	} else {
		a.info(message)
	}
	return nil
}

// fetchError turns an error of fetch into the error the command reports. version names the release for a 404, and is
// empty when the latest release was asked for.
func fetchError(err error, version string) error {
	if errors.Is(err, errNoRelease) {
		message := "no release was found"
		if version != "" {
			message = "release " + version + " was not found"
		}
		return fail.New(fail.NotFound, message, "see "+releasesPage)
	}
	return fail.New(fail.Internal, "could not reach GitHub: "+err.Error(), "check the connection and run diskette self-update again")
}

// newUpdateClient is an HTTP client whose requests wait at most updateResponseWait for the server's response and
// updateTimeout in all.
func newUpdateClient() *http.Client {
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.ResponseHeaderTimeout = updateResponseWait
	return &http.Client{Transport: transport, Timeout: updateTimeout}
}

// fetch returns the body of url, errNoRelease for an HTTP 404, and another error for any other failure, including a
// body longer than limit bytes.
func fetch(client *http.Client, url string, limit int64) ([]byte, error) {
	resp, err := client.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusOK:
		body, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
		if err != nil {
			return nil, err
		}
		if int64(len(body)) > limit {
			return nil, fmt.Errorf("the download is larger than %d bytes", limit)
		}
		return body, nil
	case http.StatusNotFound:
		return nil, errNoRelease
	default:
		return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
	}
}

// findRelease returns the line of checksums for goos and goarch, and false when it has none.
func findRelease(checksums []byte, goos, goarch string) (release, bool) {
	suffix := archiveSuffix(goos, goarch)
	for _, line := range strings.Split(string(checksums), "\n") {
		fields := strings.Fields(line)
		if len(fields) != 2 {
			continue
		}
		name := fields[1]
		if !strings.HasPrefix(name, "diskette_") || !strings.HasSuffix(name, suffix) {
			continue
		}
		version := strings.TrimSuffix(strings.TrimPrefix(name, "diskette_"), suffix)
		return release{version: version, archive: name, sum: fields[0]}, true
	}
	return release{}, false
}

// archiveSuffix is the end of the archive name for goos and goarch: _<goos>_<goarch>.tar.gz, or .zip on windows.
func archiveSuffix(goos, goarch string) string {
	if goos == "windows" {
		return "_" + goos + "_" + goarch + ".zip"
	}
	return "_" + goos + "_" + goarch + ".tar.gz"
}

// verifyArchive returns an error naming both sums when the SHA-256 of data is not want.
func verifyArchive(data []byte, want string) error {
	sum := sha256.Sum256(data)
	got := hex.EncodeToString(sum[:])
	if !strings.EqualFold(got, want) {
		return fmt.Errorf("checksum mismatch: expected %s, got %s", want, got)
	}
	return nil
}

// unpackBinary writes the diskette member of the archive in data (a zip on windows, a tar.gz elsewhere) to staged with mode 0755.
func unpackBinary(data []byte, goos, staged string) error {
	member := "diskette"
	if goos == "windows" {
		member += ".exe"
	}
	var r io.Reader
	if goos == "windows" {
		zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			return err
		}
		for _, f := range zr.File {
			if f.Name != member {
				continue
			}
			rc, err := f.Open()
			if err != nil {
				return err
			}
			defer rc.Close()
			r = rc
			break
		}
	} else {
		gz, err := gzip.NewReader(bytes.NewReader(data))
		if err != nil {
			return err
		}
		defer gz.Close()
		tr := tar.NewReader(gz)
		for {
			h, err := tr.Next()
			if err == io.EOF {
				break
			}
			if err != nil {
				return err
			}
			if h.Typeflag == tar.TypeReg && strings.TrimPrefix(h.Name, "./") == member {
				r = tr
				break
			}
		}
	}
	if r == nil {
		return errors.New("the archive has no " + member)
	}
	out, err := os.OpenFile(staged, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o755)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, r); err != nil {
		out.Close()
		return err
	}
	if err := out.Sync(); err != nil {
		out.Close()
		return err
	}
	if err := out.Close(); err != nil {
		return err
	}
	// A umask can narrow the mode the file was created with.
	return os.Chmod(staged, 0o755)
}

// writableFolder returns an error when a temporary file cannot be created and removed in dir.
func writableFolder(dir string) error {
	f, err := os.CreateTemp(dir, ".diskette-write-*")
	if err != nil {
		return err
	}
	name := f.Name()
	if err := f.Close(); err != nil {
		return err
	}
	return os.Remove(name)
}

// oldVersionRuns reports whether a recorded board is running or a tray holds tray.lock. A failure to look says false.
// It looks at nothing when the board registry does not exist, since a board or the tray creates it before it runs, and
// an update must not create the registry or tray.lock.
func oldVersionRuns() bool {
	path, err := boardsDBPath()
	if err != nil {
		return false
	}
	if _, err := os.Stat(path); err != nil {
		return false
	}
	db, dbPath, err := openBoards()
	if err != nil {
		return false
	}
	defer db.Close()
	boards, err := liveBoards(db)
	if err != nil {
		return false
	}
	if len(boards) > 0 {
		return true
	}
	lockPath := filepath.Join(filepath.Dir(dbPath), "tray.lock")
	if _, err := os.Stat(lockPath); err != nil {
		return false
	}
	held, got, err := lock.TryAcquire(lockPath)
	if err != nil {
		return false
	}
	if got {
		held.Release()
		return false
	}
	return true
}
