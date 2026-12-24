# Install script

`install.sh` (Linux and macOS, POSIX `sh`) and `install.ps1` (Windows PowerShell 5.1 and later) are at the repository root. They install the latest release in one command. The README's commands read them from `main`, so a fix to a script needs no release: every new install runs the script on `main`.

## What the scripts do

1. Find the platform: the operating system and the CPU architecture, `amd64` or `arm64`. On any other system the script stops with `Unsupported platform`.
2. Download the release's `checksums.txt`. With `DISKETTE_VERSION` unset, it comes from `https://github.com/lioneil/diskette/releases/latest/download/checksums.txt`, which GitHub serves from the newest release that is no pre-release, with no API call and no rate limit. When there is no such release, GitHub answers 404 and the script prints `No release was found`. Any other HTTP error prints `Download failed` with the URL.
3. Pick the archive for the platform from `checksums.txt`, which gives its name, its version and its SHA-256.
4. Download the archive and check its SHA-256 against `checksums.txt`. A mismatch stops the run before anything is installed.
5. Unpack `diskette` (`diskette.exe` on Windows) and install it by rename: the script copies it next to the old copy as `.diskette.new` (`diskette.exe.new` on Windows) and renames it into place, so an older copy stays whole until the new one replaces it. A failed or interrupted run leaves no partial file, no staged copy and no temporary folder. On Windows, the script first renames the old copy to `diskette.exe.old`, because Windows refuses to overwrite a program that is running and allows renaming it. When that name is taken by a copy that still runs, the script uses `diskette.exe.old.1`, then `diskette.exe.old.2` and so on. `swapBinary` in `internal/cli/selfupdate_windows.go` uses the same names. If the new copy cannot take its place, or Ctrl+C stops the script between the two renames, the script puts the old one back.
6. Run the installed diskette with its version flag and print its output as proof. On Windows, the script then removes the old copies, including the `diskette.exe~RF*.TMP` files that its earlier versions left when they replaced a running program. A copy that a board, the tray or an agent still runs stays, and the script prints that boards and agents keep the old version until they restart. A later run of the script removes it, and so does any later diskette run when its name starts with `diskette.exe.old`.
7. Write the tray launcher, as the next section says.
8. When the install folder is not on `PATH`, print the folder to add. The scripts change no shell profile, no registry key and no `PATH`.

Two environment variables change the run:

- `DISKETTE_VERSION` installs that version, such as `0.1.0` or `v0.1.0`, in place of the latest one. A pre-release always needs it.
- `DISKETTE_INSTALL_DIR` installs in that folder. The default is `~/.local/bin`, or `%LOCALAPPDATA%\Programs\diskette` on Windows.

## The tray launchers

Each release archive holds an `icons` folder with `diskette-48.png`, `diskette-128.png`, `diskette-256.png` and `diskette.svg`. After the binary is in place, the script writes a launcher that starts `diskette tray` from the install folder, so a search of the system's apps finds Diskette. The page [tray.md](../tray.md) describes the tray.

- **Linux.** `install.sh` writes `diskette.desktop` in `applications` and the icons in `icons/hicolor` (48, 128 and 256 px and the SVG), under `$XDG_DATA_HOME`, or `~/.local/share` when it is unset. It then refreshes the desktop and icon caches when `update-desktop-database` and `gtk-update-icon-cache` exist, and ignores a failure of either. `make install` writes the same files from `assets/app`, under `DATADIR`.
- **macOS.** `install.sh` writes `~/Applications/Diskette.app`: an `Info.plist` with `LSUIElement`, a two-line shell script that runs `diskette tray`, and `diskette.icns`, which `sips` and `iconutil` build from the icons. It removes an older bundle first.
- **Windows.** `install.ps1` saves `Diskette.lnk` in the Start menu's Programs folder, a shortcut to `diskette.exe tray` that opens minimized.

An archive from before the tray has no `icons` folder, and `install.sh` writes no launcher for it. When `install.sh` cannot write a launcher, it prints a message on stderr and the install stays done, since the binary is already in place.

`--uninstall` removes the launcher and leaves the binary. `install.sh --uninstall` prints each path it removed, or `No launcher is installed`. `install.ps1` has no flags when it runs through `irm | iex`, so `DISKETTE_UNINSTALL=1` in the environment does the same, and it removes the shortcut and the `HKCU:\Software\Classes\AppUserModelId\Diskette` key that the notification library registers on the first notification. It prints each path it removed, or `No launcher is installed`:

```
sh install.sh --uninstall
```

```
$env:DISKETTE_UNINSTALL = "1"
```

Every error is one line on stderr and the script exits 1. The help flag of `install.sh` prints the comment block at the top of the file. It needs the script as a file: through a pipe, the script asks for a download.

## How they are checked

The `test` job of the pull request checks lints each script: ShellCheck for `install.sh`, and PSScriptAnalyzer for `install.ps1`. Both run on Linux, in `test (ubuntu-latest)` on a pull request.

After every release is published, the `install` jobs of `release.yml` run both scripts twice against it, on Linux and Windows, each for amd64 and arm64. No job runs `install.sh` on a Mac, so try a change to its macOS part on one. The second run proves that an install replaces an older one. The Windows job also checks that the fourth line of each run is the release's version.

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
