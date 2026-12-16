# Install script

`install.sh` (Linux and macOS, POSIX `sh`) and `install.ps1` (Windows PowerShell 5.1 and later) are at the repository root. They install the latest release in one command. The README's commands read them from `main`, so a fix to a script needs no release: every new install runs the script on `main`.

## What the scripts do

1. Find the platform: the operating system and the CPU architecture, `amd64` or `arm64`. On any other system the script stops with `Unsupported platform`.
2. Download the release's `checksums.txt`. With `DISKETTE_VERSION` unset, it comes from `https://github.com/lioneil/diskette/releases/latest/download/checksums.txt`, which GitHub serves from the newest release that is no pre-release, with no API call and no rate limit. When there is no such release, GitHub answers 404 and the script prints `No release was found`. Any other HTTP error prints `Download failed` with the URL.
3. Pick the archive for the platform from `checksums.txt`, which gives its name, its version and its SHA-256.
4. Download the archive and check its SHA-256 against `checksums.txt`. A mismatch stops the run before anything is installed.
5. Unpack `diskette` (`diskette.exe` on Windows) and install it by rename: the script copies it next to the old copy as `.diskette.new` (`diskette.exe.new` on Windows) and renames it into place, so an older copy stays whole until the new one replaces it. A failed or interrupted run leaves no partial file, no staged copy and no temporary folder.
6. Run the installed diskette with its version flag and print its output as proof.
7. When the install folder is not on `PATH`, print the folder to add. The scripts change no shell profile, no registry key and no `PATH`.

Two environment variables change the run:

- `DISKETTE_VERSION` installs that version, such as `0.1.0` or `v0.1.0`, in place of the latest one. A pre-release always needs it.
- `DISKETTE_INSTALL_DIR` installs in that folder. The default is `~/.local/bin`, or `%LOCALAPPDATA%\Programs\diskette` on Windows.

Every error is one line on stderr and the script exits 1. The help flag of `install.sh` prints the comment block at the top of the file. It needs the script as a file: through a pipe, the script asks for a download.

## How they are checked

The `test` job of the pull request checks lints each script: ShellCheck for `install.sh`, and PSScriptAnalyzer for `install.ps1`. Both run on Linux, in `test (ubuntu-latest)` on a pull request.

After every release is published, the `install` jobs of `release.yml` run both scripts twice against it, on the six platforms of the release. The second run proves that an install replaces an older one. The Windows job also checks that the fourth line of each run is the release's version.

## Test a change by hand

To run a branch's script on your machine against a published release, install in a scratch folder and remove it after:

```
DISKETTE_VERSION=0.1.0 DISKETTE_INSTALL_DIR="$(mktemp -d)" sh install.sh
```

To run a pushed branch the way a user would, read the script from the raw URL of the branch:

```
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/refs/heads/BRANCH/install.sh | DISKETTE_VERSION=0.1.0 sh
```

To run the script with no release at all, lay out a release on disk and serve it:

1. Build a stamped binary, put it in an archive and write the `checksums.txt`, in the folder layout of GitHub's release URLs:

   ```
   S=$(mktemp -d)
   mkdir -p "$S/srv/lioneil/diskette/releases/download/v0.1.0" "$S/srv/lioneil/diskette/releases/latest"
   VERSION=0.1.0 make release
   tar -czf "$S/srv/lioneil/diskette/releases/download/v0.1.0/diskette_0.1.0_linux_amd64.tar.gz" diskette LICENSE README.md
   cd "$S/srv/lioneil/diskette/releases/download/v0.1.0"
   sha256sum diskette_0.1.0_linux_amd64.tar.gz > checksums.txt
   cd -
   ln -s ../download/v0.1.0 "$S/srv/lioneil/diskette/releases/latest/download"
   make build
   ```

2. Serve the folder in the foreground of a second terminal, with the same `S`, and stop it with Ctrl+C after the last step:

   ```
   python3 -m http.server 18191 --bind 127.0.0.1 --directory "$S/srv"
   ```

3. In the first terminal, make a copy of the script whose base URL is the local server:

   ```
   sed 's#https://github.com/lioneil/diskette/releases#http://127.0.0.1:18191/lioneil/diskette/releases#' install.sh > "$S/install.sh"
   ```

4. Run the copy, fed through a pipe, as piping `curl` into `sh` does:

   ```
   DISKETTE_INSTALL_DIR="$S/bin" sh < "$S/install.sh"
   ```

5. Stop the server with Ctrl+C in the second terminal, then remove the scratch folder:

   ```
   rm -rf "$S"
   ```
