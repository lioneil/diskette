package cli

import (
	"context"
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

// releaseCheckEvery is the least time between two checks for a newer release, releaseCheckTimeout how long the request
// of one may take, and releaseTryEvery how often a running board asks whether a check is due. GitHub redirects the
// request twice, which takes about 3 seconds on a slow connection. No command waits for it.
const (
	releaseCheckEvery   = 24 * time.Hour
	releaseCheckTimeout = 10 * time.Second
	releaseTryEvery     = time.Hour
)

// releaseCheckOff reports whether diskette never looks for a newer release: in a build without a release version, in a
// CI job, and when the user turned the check off.
func releaseCheckOff() bool {
	return !validRelease(Version) || os.Getenv("CI") != "" || os.Getenv("DISKETTE_NO_UPDATE_CHECK") != ""
}

// startReleaseCheck stores whether the user turned the check off, then starts diskette release-check in the background
// when the check is on and the last one is a day old. It does neither when stderr is not a terminal, so a script or an
// agent cannot change the choice. Most commands end before GitHub answers, so the request gets a process of its own and c
// never waits for it. Every failure is silent, since c does not depend on the check.
func (a *app) startReleaseCheck(c *cobra.Command) {
	if !validRelease(Version) || os.Getenv("CI") != "" || !isTerminal(a.stderr) || c.Hidden {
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
	db, err := userdb.OpenBriefly(path)
	if err != nil {
		return
	}
	defer db.Close()
	// A tray started at login never reads the shell profile, so the boards it starts follow what a terminal saw.
	off := releaseCheckOff()
	_ = db.SetReleaseCheckOff(off)
	if off || c.Name() == "self-update" {
		return
	}
	exe, err := os.Executable()
	if err != nil {
		return
	}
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

// storeLatestRelease asks GitHub for the latest release and stores its version in db. The version comes from the
// release's checksums.txt, so it is one self-update can install on this platform. The request ends with ctx.
func storeLatestRelease(ctx context.Context, db *userdb.DB) error {
	client := &http.Client{Timeout: releaseCheckTimeout}
	sums, err := fetch(ctx, client, releasesURL+"/latest/download/checksums.txt", maxChecksumsSize)
	if err != nil {
		return fetchError(err, "")
	}
	rel, ok := findRelease(sums, runtime.GOOS, runtime.GOARCH)
	if !ok || !validRelease(rel.version) {
		return nil
	}
	return db.SetLatestRelease(rel.version)
}

// watchReleases checks for a newer release until ctx ends, so a board that runs for days hears of one without a command
// in a terminal. It tries at once and then every releaseTryEvery, and the claim it shares with the commands keeps the
// machine to one request every releaseCheckEvery. A try does nothing while the stored choice is off.
func watchReleases(ctx context.Context, db *userdb.DB) {
	tick := time.NewTicker(releaseTryEvery)
	defer tick.Stop()
	for {
		if !storedCheckOff(db) {
			if due, err := db.ClaimReleaseCheck(time.Now(), releaseCheckEvery); err == nil && due {
				// The board does not depend on the check, so its error is dropped.
				_ = storeLatestRelease(ctx, db)
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
		}
	}
}

// releaseCheckCmd is the hidden command startReleaseCheck runs to check in a process of its own.
func (a *app) releaseCheckCmd() *cobra.Command {
	return &cobra.Command{
		Use:    "release-check",
		Short:  "Store the version of the latest release (run by diskette once a day)",
		Hidden: true,
		Args:   args(0, "release-check"),
		RunE: func(c *cobra.Command, _ []string) error {
			if releaseCheckOff() {
				return nil
			}
			db, _, err := openBoards()
			if err != nil {
				return err
			}
			defer db.Close()
			return storeLatestRelease(c.Context(), db)
		},
	}
}

// storedCheckOff reports whether the choice stored in db turns the check off. A choice that cannot be read counts as
// off, since it may be the user's wish to send nothing.
func storedCheckOff(db *userdb.DB) bool {
	off, err := db.ReleaseCheckOff()
	return off || err != nil
}

// newerRelease is the stored latest release when it is newer than the running diskette, and empty otherwise or while the
// check is turned off.
func newerRelease(db *userdb.DB) string {
	if releaseCheckOff() || storedCheckOff(db) {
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
