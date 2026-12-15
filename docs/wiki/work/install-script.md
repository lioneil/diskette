# Install script

`install.sh` (Linux and macOS, POSIX `sh`) and `install.ps1` (Windows PowerShell 5.1 and later) are at the repository root. They install the latest release in one command. The README's commands read them from `main`, so a fix to a script reaches every new install without a release.

## What the scripts do

1. Find the platform: the operating system and the CPU architecture, `amd64` or `arm64`. Any other system stops with `Unsupported platform`.
2. Download the release's `checksums.txt`. With `DISKETTE_VERSION` unset, it comes from `https://github.com/lioneil/diskette/releases/latest/download/checksums.txt`, which GitHub serves from the newest release that is no pre-release, with no API call and no rate limit. When there is no such release, GitHub answers 404 and the script prints `No release was found`.
3. Pick the archive for the platform from `checksums.txt`, which gives its name, its version and its SHA-256.
4. Download the archive and check its SHA-256 against `checksums.txt`. A mismatch stops the run before anything is installed.
5. Unpack `diskette` (`diskette.exe` on Windows) and install it by rename: the script copies it next to the old copy as `.diskette.new` (`diskette.exe.new` on Windows) and renames it into place, so an older copy stays whole until the new one replaces it. A failed run leaves no partial file and no temporary folder.
6. Run the installed `diskette --version` and print its output as proof.
7. When the install folder is not on `PATH`, print the folder to add. The scripts change no shell profile, no registry key and no `PATH`.

Two environment variables change the run:

- `DISKETTE_VERSION` installs that version, such as `0.1.0` or `v0.1.0`, in place of the latest one. A pre-release always needs it.
- `DISKETTE_INSTALL_DIR` installs in that folder. The default is `~/.local/bin`, or `%LOCALAPPDATA%\Programs\diskette` on Windows.

Every error is one line on stderr and the script exits 1. `install.sh --help` prints the comment block at the top of the file.

## How they are checked

The `test` job of the pull request checks lints each script: ShellCheck on Linux for `install.sh`, and PSScriptAnalyzer on Windows for `install.ps1`.

After every release is published, the `install` jobs of `release.yml` run both scripts twice against it, on the six platforms of the release. The second run proves that an install replaces an older one.

## Test a change by hand

To run a branch's script on this machine against a published release, install in a scratch folder and remove it after:

```
DISKETTE_VERSION=0.1.0-rc.3 DISKETTE_INSTALL_DIR="$(mktemp -d)" sh install.sh
```

To run a pushed branch the way a user would, read the script from the raw URL of the branch:

```
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/refs/heads/BRANCH/install.sh | DISKETTE_VERSION=0.1.0-rc.3 sh
```

To run the script with no release at all, lay out a release on disk and serve it:

1. Build a stamped binary, put it in an archive and write the `checksums.txt`, in the folder layout of GitHub's release URLs:

   ```
   S=$(mktemp -d)
   mkdir -p "$S/srv/lioneil/diskette/releases/download/v0.1.0" "$S/srv/lioneil/diskette/releases/latest"
   VERSION=0.1.0 make release
   tar -czf "$S/srv/lioneil/diskette/releases/download/v0.1.0/diskette_0.1.0_linux_amd64.tar.gz" diskette LICENSE README.md
   (cd "$S/srv/lioneil/diskette/releases/download/v0.1.0" && sha256sum diskette_0.1.0_linux_amd64.tar.gz > checksums.txt)
   ln -s ../download/v0.1.0 "$S/srv/lioneil/diskette/releases/latest/download"
   make build
   ```

2. Serve the folder, and keep the process id to stop the server later:

   ```
   python3 -m http.server 18191 --bind 127.0.0.1 --directory "$S/srv" > "$S/server.log" 2>&1 &
   echo $! > "$S/server.pid"
   ```

3. Make a copy of the script whose base URL is the local server:

   ```
   sed 's#https://github.com/lioneil/diskette/releases#http://127.0.0.1:18191/lioneil/diskette/releases#' install.sh > "$S/install.sh"
   ```

4. Run the copy, fed through a pipe as `curl | sh` does:

   ```
   DISKETTE_INSTALL_DIR="$S/bin" sh < "$S/install.sh"
   ```

5. Stop the server and remove the scratch folder:

   ```
   kill "$(cat "$S/server.pid")"
   rm -rf "$S"
   ```
