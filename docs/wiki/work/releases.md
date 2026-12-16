# Releases

A release is a version tag pushed to GitHub. The tag starts a workflow that builds the binaries, checks each one on its own platform and publishes them as a GitHub release.

## How a release is built

Pushing a tag that starts with `v` runs `.github/workflows/release.yml`. The `checks` job runs first: it calls `ci.yml`, which runs the web checks and the Go checks on Linux, macOS and Windows, and nothing is built when one fails. A failure there asks for a fix on `main`, then deleting the tag, locally and on GitHub, and pushing it again.

The `build` job runs GoReleaser, which builds the web board, generates the third-party notices and compiles six binaries (Linux, macOS and Windows, each for amd64 and arm64). Each binary goes into an archive with `LICENSE`, `README.md` and `THIRD-PARTY-NOTICES.txt`, and a `checksums.txt` file lists the SHA-256 of every archive.

Six `smoke` jobs then unpack one archive each on a runner of its own platform and run `--version`, `init`, `new`, `move` and `list`. The `publish` job creates the release only when all six pass, and it checks that the release holds exactly seven files: the six archives and `checksums.txt`. The archives are named `diskette_<version>_<os>_<arch>`, with a `.tar.gz` extension and a `.zip` extension on Windows.

After `publish`, six `install` jobs run the install scripts on the same six platforms against the published release: `install.sh` fed to `sh` on Linux and macOS, and `install.ps1` fed to `Invoke-Expression` in Windows PowerShell 5.1 on Windows. Each job runs the script twice, so the second run replaces the first install, and checks that the installed diskette prints the tag's version for its version flag. A pre-release is installed by its version, since GitHub's latest release skips pre-releases; a release is installed as the latest one, as the README's command does. The release is already published when these jobs run, so a failure there leaves it in place: fix the script on `main`, which every new install reads. The install script's own page is [install-script.md](install-script.md).

## Cut a release

1. Make sure `main` has the commit to release and its checks pass, then tag it and push the tag:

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

## Pre-releases

A tag with a hyphen, such as `v0.1.0-rc.1`, publishes as a pre-release, and the release page marks it so. Its binary prints `0.1.0-rc.1` for `--version`.

## When a run fails

A failed smoke job stops `publish`, so no release exists and the tag can move. Fix the cause on a branch, merge it, then delete the tag and tag the fixed commit on `main`:

```
git push origin :refs/tags/v0.1.0
git tag -d v0.1.0
```

The repository has immutable releases turned on, so a published release keeps its files and its tag for good. Deleting a published release frees nothing: GitHub refuses to create its tag again (`GH013`, creations being restricted). A fix after a published release takes the next version, such as `v0.1.1`, or the next candidate, such as `v0.1.0-rc.2`.

## Build one locally

`make release` builds the one binary for this machine, statically linked as the release archives are, and stamps `VERSION` into it. Build one, check its version and go back to the unstamped build:

```
VERSION=0.1.0 make release
./diskette --version
make build
```

The check prints `diskette 0.1.0`. `make build` makes an unstamped binary that prints `diskette dev`.
