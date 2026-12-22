# Releases

A release is a version tag pushed to GitHub. The tag starts a workflow that builds the binaries, checks each one on its own platform and publishes them as a GitHub release.

## How a release is built

Pushing a tag that starts with `v` runs `.github/workflows/release.yml`. The `checks` job runs first: it calls `ci.yml`, which runs the web checks and the Go checks on Linux, macOS and Windows, and nothing is built when one fails. The section [When a run fails](#when-a-run-fails) says how to recover.

The `build` job runs GoReleaser on a Mac runner, since the macOS system tray needs cgo and Apple's compiler. GoReleaser builds the web board, generates the third-party notices and compiles six binaries (Linux, macOS and Windows, each for amd64 and arm64): the Linux and Windows ones with `CGO_ENABLED=0`, and the two macOS ones with cgo. Each binary goes into an archive with `LICENSE`, `README.md`, `THIRD-PARTY-NOTICES.txt` and an `icons` folder with the app icons that the install scripts use for the tray launchers, and a `checksums.txt` file lists the SHA-256 of every archive.

A run started by hand, with `workflow_dispatch`, builds the six archives as version `0.0.0-rehearsal` and smoke-tests each on its platform. It publishes nothing and runs no install job, so it rehearses a release without a tag:

```
gh workflow run release.yml --repo lioneil/diskette --ref BRANCH
```

Six `smoke` jobs then unpack one archive each on a runner of its own platform and run `--version`, `init`, `new`, `move` and `list`. The `publish` job creates the release only when all six pass, and it checks that the release holds exactly seven files: the six archives and `checksums.txt`. The archives are named `diskette_<version>_<os>_<arch>`, with a `.tar.gz` extension and a `.zip` extension on Windows.

After `publish`, six `install` jobs run the install scripts on the same six platforms against the published release: `install.sh` fed to `sh` on Linux and macOS, and `install.ps1` fed to `Invoke-Expression` in Windows PowerShell 5.1 on Windows. Each job runs the script twice, so the second run replaces the first install, and checks that the installed diskette prints the tag's version for its version flag. Each job then runs the installed diskette's self-update to version 0.1.0 and checks that it prints diskette 0.1.0; on Windows that swaps the binary of the running process, so it proves the rename aside, and the removal of diskette.exe.old is proved by a unit test the checks job runs on windows-latest. A pre-release is installed by its version, since GitHub's latest release skips pre-releases; a release is installed as the latest one, as the README's command does. The release is already published when these jobs run, so a failure there leaves it in place: fix the script on `main`, which every new install reads. The install script's own page is [install-script.md](install-script.md).

## Cut a release

1. Make sure `main` has the commit to release and its checks pass. The pull request checks of `main` run on Linux only, so start `ci.yml` by hand on `main` before tagging to see macOS and Windows:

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

3. Open the releases page and check that it lists the seven files, and that the six install jobs of the run passed.

## How users hear about it

An installed diskette reads the latest release's `checksums.txt` at most once every 24 hours and then names the newer version in `diskette --version`, at `diskette serve` startup and in the About modal. A user therefore hears about a release within a day of their next command in a terminal. GitHub's latest release skips pre-releases, so a candidate is announced to nobody, and a user running one hears about the final release. The check is in `internal/cli/releasecheck.go`.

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

`make release` builds the one binary for this machine and stamps `VERSION` into it. On Linux and Windows the binary is statically linked. On macOS, `make release` builds with cgo, as the release does, and the binary links Cocoa dynamically; `CGO=0` builds without cgo, which has no tray. The system tray's page is [tray.md](../tray.md). Build one, check its version and go back to the unstamped build:

```
VERSION=0.1.0 make release
./diskette --version
make build
```

The check prints `diskette 0.1.0`. `make build` makes an unstamped binary that prints `diskette dev`.
