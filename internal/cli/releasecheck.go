package cli

import (
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"

	"github.com/spf13/cobra"
	"golang.org/x/mod/semver"

	"github.com/lioneil/diskette/internal/userdb"
)

// releaseCheckEvery is the least time between two checks for a newer release, and releaseCheckTimeout how long the
// request of one may take. GitHub redirects the request twice, which takes about 3 seconds on a slow connection. No
// command waits for it, but on Windows the install script cannot replace diskette.exe while the check runs from it.
const (
	releaseCheckEvery   = 24 * time.Hour
	releaseCheckTimeout = 10 * time.Second
)

// releaseCheckOff reports whether diskette never looks for a newer release: in a build without a release version, in a
// CI job, and when the user turned the check off.
func releaseCheckOff() bool {
	return !validRelease(Version) || os.Getenv("CI") != "" || os.Getenv("DISKETTE_NO_UPDATE_CHECK") != ""
}

// startReleaseCheck starts diskette release-check in the background when stderr is a terminal and the last check is a
// day old. Most commands end before GitHub answers, so the request gets a process of its own and c never waits for it.
// Every failure is silent, since c does not depend on the check.
func (a *app) startReleaseCheck(c *cobra.Command) {
	if releaseCheckOff() || !isTerminal(a.stderr) || c.Hidden || c.Name() == "self-update" {
		return
	}
	for p := c; p != nil; p = p.Parent() {
		if p.Name() == "mcp" {
			return
		}
	}
	path, err := boardsDBPath()
	if err != nil {
		return
	}
	exe, err := os.Executable()
	if err != nil {
		return
	}
	db, err := userdb.OpenBriefly(path)
	if err != nil {
		return
	}
	defer db.Close()
	if due, err := db.ClaimReleaseCheck(time.Now(), releaseCheckEvery); err != nil || !due {
		return
	}
	child, err := startDetached(func() *exec.Cmd {
		check := exec.Command(exe, "release-check")
		// The check must not hold the project folder as its working directory.
		check.Dir = filepath.Dir(path)
		return check
	})
	if err == nil {
		// serve can run for days, and a child nobody waits for would stay in its process list as a zombie.
		go child.Wait()
	}
}

// releaseCheckCmd is the hidden command startReleaseCheck runs: it asks GitHub for the latest release and stores its
// version. The version comes from the release's checksums.txt, so it is one self-update can install on this platform.
func (a *app) releaseCheckCmd() *cobra.Command {
	return &cobra.Command{
		Use:    "release-check",
		Short:  "Store the version of the latest release (run by diskette once a day)",
		Hidden: true,
		Args:   args(0, "release-check"),
		RunE: func(_ *cobra.Command, _ []string) error {
			if releaseCheckOff() {
				return nil
			}
			client := &http.Client{Timeout: releaseCheckTimeout}
			sums, err := fetch(client, releasesURL+"/latest/download/checksums.txt", maxChecksumsSize)
			if err != nil {
				return fetchError(err, "")
			}
			rel, ok := findRelease(sums, runtime.GOOS, runtime.GOARCH)
			if !ok || !validRelease(rel.version) {
				return nil
			}
			db, _, err := openBoards()
			if err != nil {
				return err
			}
			defer db.Close()
			return db.SetLatestRelease(rel.version)
		},
	}
}

// newerRelease is the stored latest release when it is newer than the running diskette, and empty otherwise.
func newerRelease(db *userdb.DB) string {
	if releaseCheckOff() {
		return ""
	}
	latest, err := db.LatestRelease()
	if err != nil || !validRelease(latest) || semver.Compare("v"+latest, "v"+Version) <= 0 {
		return ""
	}
	return latest
}

// releaseNotice is the line that names a newer release and the command that installs it. It is empty when db is nil,
// when no newer release is known, and when stderr is not a terminal.
func (a *app) releaseNotice(db *userdb.DB) string {
	if db == nil || !isTerminal(a.stderr) {
		return ""
	}
	latest := newerRelease(db)
	if latest == "" {
		return ""
	}
	return "diskette " + latest + " is out: run diskette self-update"
}

// versionNotice prints the notice under the version diskette --version printed.
func (a *app) versionNotice() {
	if releaseCheckOff() || !isTerminal(a.stderr) {
		return
	}
	path, err := boardsDBPath()
	if err != nil {
		return
	}
	db, err := userdb.OpenBriefly(path)
	if err != nil {
		return
	}
	defer db.Close()
	if notice := a.releaseNotice(db); notice != "" {
		fmt.Fprintln(a.stderr, notice)
	}
}
