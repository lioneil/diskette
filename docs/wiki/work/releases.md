# Releases

A release is a version tag pushed to GitHub. The tag starts a workflow that builds the binaries for Linux, macOS and Windows, checks the Linux and Windows ones on their own platforms and publishes all of them as a GitHub release.

## How a release is built

Pushing a tag that starts with `v` runs `.github/workflows/release.yml`. The `checks` job runs first: it calls `ci.yml`, which runs the web checks and the Go checks on Linux and Windows, and nothing is built when one fails. The section [When a run fails](#when-a-run-fails) says how to recover.

The `build` job runs GoReleaser on a Linux runner. GoReleaser builds the web board, generates the third-party notices and compiles six binaries (Linux, macOS and Windows, each for amd64 and arm64), all with `CGO_ENABLED=0`. Go's linker signs the arm64 macOS binary ad hoc, which Apple silicon requires of a program. Each binary goes into an archive with `LICENSE`, `README.md`, `THIRD-PARTY-NOTICES.txt` and an `icons` folder with the app icons that the install scripts use for the tray launchers, and a `checksums.txt` file lists the SHA-256 of every archive.

A run started by hand, with `workflow_dispatch`, builds the six archives as version `0.0.0-rehearsal` and smoke-tests the Linux and Windows ones. It publishes nothing and runs no install job, so it rehearses a release without a tag:

```
gh workflow run release.yml --repo lioneil/diskette --ref BRANCH
```

Four `smoke` jobs then unpack the Linux and Windows archives, one each on a runner of its own platform, and run `--version`, `init`, `new`, `move` and `list`. The `publish` job creates the release only when all four pass, and it checks that the release holds exactly seven files: the six archives and `checksums.txt`. The archives are named `diskette_<version>_<os>_<arch>`, with a `.tar.gz` extension and a `.zip` extension on Windows.

After `publish`, four `install` jobs run the install scripts on the same four platforms against the published release: `install.sh` fed to `sh` on Linux, and `install.ps1` fed to `Invoke-Expression` in Windows PowerShell 5.1 on Windows. Each job runs the script twice, so the second run replaces the first install, and checks that the installed diskette prints the tag's version for its version flag. Each job then runs the installed diskette's self-update to version 0.1.0 and checks that it prints diskette 0.1.0; on Windows that swaps the binary of the running process, so it proves the rename aside, and the removal of diskette.exe.old is proved by a unit test the checks job runs on windows-latest. A pre-release is installed by its version, since GitHub's latest release skips pre-releases; a release is installed as the latest one, as the README's command does. The release is already published when these jobs run, so a failure there leaves it in place: fix the script on `main`, which every new install reads. The install script's own page is [install-script.md](install-script.md).

## macOS in a release

No job of a release runs on a Mac. GitHub is often short of Mac runners, and a release that needs one waits for it or fails. The trade-off is that a fault only macOS shows can be published, and `diskette self-update` then offers it to Mac users. Two checks cover part of that:

- The Linux job of `ci.yml` runs `go vet` for both macOS architectures, on every pull request and every release, so macOS code that does not compile fails there.
- A run of `ci.yml` started by hand also runs the Go checks on a Mac when its `macos` option is on. Start one for a change to macOS code, such as the tray or Start at login:

  ```
  gh workflow run ci.yml --repo lioneil/diskette --ref BRANCH -f macos=true
  ```

## Cut a release

1. Make sure `main` has the commit to release and its checks pass. The pull request checks of `main` run on Linux only, so start `ci.yml` by hand on `main` before tagging to see Windows, and add `-f macos=true` when the release changes macOS code:

   ```
   gh workflow run ci.yml --repo lioneil/diskette --ref main
   ```

   Then tag the commit and push the tag:

   ```
   git switch main
   git pull
   git tag v0.1.0
   git push origin v0.1.0
   ```

2. Watch the run until it ends:

   ```
   gh run watch
   ```

3. Open the releases page and check that it lists the seven files, and that the four install jobs of the run passed.

## How users hear about it

An installed diskette reads the latest release's `checksums.txt` after a command in a terminal and from a running board, at most once every 24 hours for the whole machine. It then names the newer version in `diskette --version`, at `diskette serve` startup and in the About modal. The board also shows a blue dot on the user menu's button and a New version row in the user menu and in Settings, which opens the update command. A user therefore hears about a release within about a day while a board is running, or else within a day of their next command in a terminal. GitHub's latest release skips pre-releases, so a candidate is announced to nobody, and a user running one hears about the final release. The check is in `internal/cli/releasecheck.go`.

## Pre-releases

A tag with a hyphen, such as `v0.1.0-rc.1`, publishes as a pre-release, and the release page marks it so. Its binary prints `0.1.0-rc.1` for `--version`.

## When a run fails

A failed `checks` job, like a failed smoke job, stops the run before `publish`, so nothing is published and the tag can move. A job that GitHub never gave a runner ("The job was not acquired by Runner of type hosted") needs no fix and no new tag: re-run the failed jobs from the run's page in the Actions tab. For a code failure, fix the cause on a branch, merge it, then delete the tag and tag the fixed commit on `main`:

```
git push origin :refs/tags/v0.1.0
git tag -d v0.1.0
```

A fix after a published release takes the next version, such as `v0.1.1`, or the next candidate, such as `v0.1.0-rc.2`. Immutable releases are turned off, so a published release can be deleted with its tag, but an installer may already have fetched it.

## Build one locally

`make release` builds the one binary for this machine and stamps `VERSION` into it. It builds without cgo, as the release does. On Linux and Windows the binary is statically linked, and on macOS it links the system frameworks dynamically. The system tray's page is [tray.md](../tray.md). Build one, check its version and go back to the unstamped build:

```
VERSION=0.1.0 make release
./diskette --version
make build
```

The check prints `diskette 0.1.0`. `make build` makes an unstamped binary that prints the commit it was built from, with the commit's date in local time. It adds `uncommitted changes` when the folder had any, untracked files included:

```
diskette dev (e23a77f4, 2026-12-28 22:04, uncommitted changes)
```

To see whether that build is current, compare the commit with `git log -1`. A build without git data, such as one from a source archive, prints `diskette dev`. Go does not read a linked git worktree: a build there also prints `diskette dev`, or the main checkout's commit when the worktree is inside it.
