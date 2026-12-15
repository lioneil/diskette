# Install Diskette with one script

**Goal:** Add `install.sh` (Linux and macOS, POSIX `sh`) and `install.ps1` (Windows, PowerShell 5.1 and later) at the repository root, which download the release archive for the machine, check it against the release's `checksums.txt`, install `diskette` in a folder the user owns and print `diskette --version` as proof; make them the README's first way to install, and run them against every published release.

**Architecture:** Two phases. Phase 1 is local: the two scripts, a lint step for each in the pull request checks, an `install` job in `release.yml` that runs both scripts against the release it just published, the README's Installation section, a new wiki page and a paragraph in the releases page, ending with a run of `install.sh` against a local copy of a release. Phase 2 is on GitHub: push the branch, open the draft pull request, and push the pre-release tag `v0.1.0-rc.3` on the branch head, which runs the new `install` jobs on all six platforms, then run `install.sh` on this machine against that real release. The scripts find the latest version in the `checksums.txt` of `https://github.com/lioneil/diskette/releases/latest/download/`, which GitHub redirects to the newest published release that is no pre-release, and which answers 404 when there is none (both checked with `curl -sI` on 2026-12-15). This replaces the ticket's redirect parsing, which PowerShell 5.1 and BusyBox `wget` make hard; the ticket's Amendments record the change.

**Tech stack:** POSIX `sh` (tested with `dash` and BusyBox `sh` here, `dash` on Ubuntu runners, `/bin/sh` on macOS runners), `curl` or `wget` (GNU or BusyBox), `sha256sum` or `shasum`, `tar`; Windows PowerShell 5.1 (`Invoke-WebRequest`, `Get-FileHash`, `Expand-Archive`); ShellCheck and PSScriptAnalyzer, which the GitHub runner images ship (`ubuntu-latest` has `shellcheck`, `windows-latest` has the `PSScriptAnalyzer` module; the pull request's checks prove both); GitHub Actions as in `release.yml` today (`actions/checkout@v7`).

## Global constraints

- The user's go-ahead in the session is needed for every tag push and every release or tag deletion. Each such step is marked **Needs the user** and stops until the user says go. Immutable releases are on, so a published tag is never reused: a fix after `v0.1.0-rc.3` is published takes `v0.1.0-rc.4`.
- `.github/workflows/ci.yml` gains steps only, no job. Its job names stay `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)`, which the ruleset requires.
- `go.mod`, `go.sum` and `web/package.json` gain nothing. The scripts call only tools a stock system has.
- The release asset names are fixed by `.goreleaser.yaml` (`name_template: "{{ .ProjectName }}_{{ .Version }}_{{ .Os }}_{{ .Arch }}"`, `.tar.gz`, `.zip` on Windows) and the tag is the version with a `v` in front:

  ```
  https://github.com/lioneil/diskette/releases/download/v0.1.0/diskette_0.1.0_linux_amd64.tar.gz
  https://github.com/lioneil/diskette/releases/download/v0.1.0/diskette_0.1.0_windows_arm64.zip
  https://github.com/lioneil/diskette/releases/download/v0.1.0/checksums.txt
  https://github.com/lioneil/diskette/releases/latest/download/checksums.txt
  ```

  Each line of `checksums.txt` is a lowercase SHA-256, two spaces and a file name. Each archive holds `diskette` (`diskette.exe` on Windows), `LICENSE`, `README.md` and `THIRD-PARTY-NOTICES.txt` at its top level.
- Output is plain lines on stdout, with no color codes and no progress bar. A successful run prints, on Linux:

  ```
  Downloading diskette 0.1.0 for linux/amd64
  Checksum OK
  Installed /home/ada/.local/bin/diskette
  diskette 0.1.0
  ```

  and on Windows:

  ```
  Downloading diskette 0.1.0 for windows/amd64
  Checksum OK
  Installed C:\Users\ada\AppData\Local\Programs\diskette\diskette.exe
  diskette 0.1.0
  ```

  The fourth line is the installed binary's own `--version` output. When the install folder is not on `PATH`, a fifth line follows, with the folder:

  ```
  Add /home/ada/.local/bin to your PATH to run diskette from anywhere.
  ```

- Errors go to stderr, one line each, and the script exits 1. The full list, with the script that prints each:

  ```
  Unsupported platform: FreeBSD amd64                       install.sh, the raw uname -s and uname -m
  Unsupported platform: Windows X86                         install.ps1, the OS architecture .NET reports
  Unsupported platform: run install.sh on Linux and macOS   install.ps1 run by PowerShell on another system
  Unknown option: --force                                   install.sh, any argument other than -h or --help
  curl or wget is required                                  install.sh
  sha256sum or shasum is required                           install.sh
  tar and gzip are required                                 install.sh
  Cannot create a temporary folder
  HOME is not set: run again with DISKETTE_INSTALL_DIR set to a folder you own   install.sh, HOME and DISKETTE_INSTALL_DIR both empty
  Download install.sh and run sh install.sh --help to read its options           install.sh --help through a pipe
  Release 9.9.9 was not found                               DISKETTE_VERSION set, checksums.txt answered 404
  No release was found                                      DISKETTE_VERSION unset, checksums.txt answered 404
  Download failed: <the URL>                                any other download failure, other HTTP errors included
  Release 0.1.0 has no archive for linux/amd64              DISKETTE_VERSION set, checksums.txt has no line for the platform
  The latest release has no archive for linux/amd64         DISKETTE_VERSION unset, the same
  Checksum mismatch: expected <hash>, got <hash>
  Cannot unpack diskette_0.1.0_linux_amd64.tar.gz
  Cannot write to /usr/local/bin: run again with DISKETTE_INSTALL_DIR set to a folder you own
  Cannot replace C:\Users\ada\AppData\Local\Programs\diskette\diskette.exe: close every running diskette and run again   install.ps1
  /home/ada/.local/bin/diskette did not run                 the installed binary's --version exited non-zero
  ```

- A failed or interrupted run leaves no partial `diskette`, no staged `.diskette.new` or `diskette.exe.new` and no temp directory behind. No other tool's error line reaches the terminal.
- The scripts never prompt, never change a shell profile, the registry or `PATH`, and work piped: `curl -fsSL URL | sh` and `irm URL | iex`.
- Commits are a Conventional Commits subject only, imperative, with no ticket code in a commit that changes a script, workflow or the README, and no trailer or attribution of any kind. No ticket code, phase or task label in a script, workflow, the README or a wiki page.
- The hand-off runs no long suites and no linters (CLAUDE.md, Review phase). The lint of the two scripts runs in Task 1 and Task 2 and in the pull request's checks.
- No em dash or en dash. No negative parallelism. No dead spatial metaphor in a file. US spelling. Never hard-wrap Markdown.

## Code grounding

Confidence notes: the GitHub URL behavior above was checked read-only with `curl -sI` against this repository (404, no release) and against `goreleaser/goreleaser` (302 to `releases/download/v2.20.6/checksums.txt`). The scripts' code is untested until Task 1, Task 2 and the Phase 1 Manual run it; `install.ps1` first runs in the Phase 2 tag run, since this machine has no Windows.

- Create: `install.sh`: the Linux and macOS installer.
  - Reuse: no installer exists. `scripts/notices.sh` is the closest shell script for the header comment style; `install.sh` differs on purpose: `#!/bin/sh` and POSIX syntax, since `curl | sh` runs it with `dash` on Ubuntu and Debian and with BusyBox `sh` on Alpine, where `bash` is often missing. The `make install` target in `Makefile` installs to the same default folder, `$HOME/.local/bin`, so a source build and a script install replace each other.
  - Tests: none (peripheral, a script; Testing effort adds no test by default). Covered by the Phase 1 Manual, the Phase 2 tag run and the User Testing Guide.
  - Layers: none of the server, API, CLI, MCP or web board changes. The script runs the CLI's existing `--version` flag (`Execute` in `internal/cli/root.go`, `root.SetVersionTemplate("diskette {{.Version}}\n")`).
- Create: `install.ps1`: the Windows installer.
  - Reuse: none exists; it mirrors `install.sh` step for step, with the same output lines.
  - Tests: none (peripheral). Covered by the Phase 2 tag run on `windows-latest` and `windows-11-arm`.
  - Layers: none.
- Modify: `.github/workflows/ci.yml`: two steps in the `test` job, after `Build`: `shellcheck install.sh` when `runner.os == 'Linux'`, and `Invoke-ScriptAnalyzer -Path install.ps1 -EnableExit` under `shell: pwsh` when `runner.os == 'Windows'`.
  - Reuse: the existing `test` matrix job, so no job is added and the required check names stay the same.
  - Shared defaults: the job's `defaults.run.shell` is `bash`; the Windows step sets `shell: pwsh` itself.
  - Layers: none.
- Modify: `.github/workflows/release.yml`: a fourth job, `install`, after `publish`, with the six runners of the `smoke` matrix; and the header comment names it.
  - Reuse: the `smoke` job's `matrix.include` list, copied as is (`linux_amd64` on `ubuntu-latest`, `linux_arm64` on `ubuntu-24.04-arm`, `darwin_amd64` on `macos-15-intel`, `darwin_arm64` on `macos-latest`, `windows_amd64` on `windows-latest`, `windows_arm64` on `windows-11-arm`). Rejected: running the scripts inside `smoke`, which runs before `publish`, when the release's files are not public yet.
  - Layers: none.
- Modify: `README.md`: the `## Installation` section: the install script first, today's source build under a new `### Building from Source` subsection. The badge row and the contents line at line 20 (`[Installation](#installation)`) stay as they are.
- Create: `docs/wiki/work/install-script.md`: how the scripts work and how to test them.
  - Reuse: `docs/wiki/work/releases.md` for the page's shape (a short lead, then task sections with numbered steps and fenced commands).
- Modify: `docs/wiki/work/releases.md`: the `## How a release is built` section gains a paragraph on the `install` jobs, and `## Cut a release` step 3 also checks them.

## Phase 1: the scripts, their checks and the docs

Everything that ships, tested on this machine against a release laid out locally. It can be reviewed without a tag.

### Task 1: install.sh

**Kind:** peripheral (a script; it holds the download check, so the Manual drives every error path)
**Breaking cases:** a second run over an existing install (reused state, targets the replace step and a leftover temp file); a run in a BusyBox-only environment with `wget` and no `curl` (the product's real entry point on Alpine, targets GNU-only flags)

**Files:**

- Create: `install.sh`

- [x] **Step 1: Write the script.** `#!/bin/sh`, `set -u` and no `set -e` (every step checks its own result, which keeps the exit paths readable under `dash`), mode 755 in git (`git update-index --chmod=+x install.sh` if the file system loses it). Order of work:
  1. A comment block from line 2 that `--help` prints, holding this text:

     ```
     # Installs diskette, the Markdown ticket board, from a GitHub release.
     #
     #   curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
     #
     # Downloads the archive for this system and the release's checksums.txt, checks the archive's SHA-256, and
     # installs diskette in the install folder, replacing an older copy there. Changes no shell profile and no PATH.
     #
     # Options, read from the environment:
     #   DISKETTE_VERSION      the version to install, such as 0.1.0 (default: the latest release)
     #   DISKETTE_INSTALL_DIR  the folder to install in (default: $HOME/.local/bin)
     #
     # Options, given to sh install.sh:
     #   -h, --help            print this text
     ```

     `--help` prints the block without the leading `# ` from the file itself, with `sed -n '2,/^$/s/^# \{0,1\}//p' "$0"` or an equivalent that stops at the first blank line; it is reached only from a file run (`sh install.sh --help`), where `$0` is the file.
  2. Every statement after the comment lives in functions, and the last line is `main "$@"`, so a download cut short by the network defines functions and runs nothing.
  3. Arguments: `-h` or `--help` prints the help and exits 0; any other argument prints `Unknown option: <arg>` to stderr and exits 1.
  4. Platform: `uname -s` of `Linux` gives `linux` and `Darwin` gives `darwin`; `uname -m` of `x86_64` or `amd64` gives `amd64`, and `aarch64` or `arm64` gives `arm64`. Any other value prints `Unsupported platform: <uname -s> <uname -m>` (the raw values).
  5. Tools, checked before any download: `curl` else `wget`, else `curl or wget is required`; `sha256sum` else `shasum`, else `sha256sum or shasum is required`. `command -v` finds them.
  6. A temp directory from `mktemp -d`, removed by `trap 'rm -rf "$tmp"' EXIT` with `trap 'exit 1' HUP INT TERM`, so `dash` also cleans up on Ctrl+C.
  7. `DISKETTE_VERSION` loses one leading `v` (`0.1.0` and `v0.1.0` both work). Set: the checksums URL is `https://github.com/lioneil/diskette/releases/download/v$version/checksums.txt`. Unset: `https://github.com/lioneil/diskette/releases/latest/download/checksums.txt`. The base `https://github.com/lioneil/diskette/releases` is one variable at the top of `main`, so the Phase 1 Manual can point a copy at a local server by changing one line.
  8. Download `checksums.txt`. The download function maps the tool's exit code, since `curl -f` exits 22 on an HTTP error and GNU `wget` exits 8 (BusyBox `wget` exits 1 for every failure, so on Alpine a missing release reads `Download failed`):

     ```sh
     # Downloads $1 to $2. Returns 0 when it worked, 2 when the server answered with an HTTP error, 1 otherwise.
     fetch() {
     	if [ "$downloader" = curl ]; then
     		curl -fsL -o "$2" "$1"
     		status=$?
     		[ "$status" -eq 22 ] && return 2
     	else
     		wget -q -O "$2" "$1"
     		status=$?
     		[ "$status" -eq 8 ] && return 2
     	fi
     	[ "$status" -eq 0 ] || return 1
     }
     ```

     Status 2 prints `Release <version> was not found` when `DISKETTE_VERSION` is set and `No release was found` when it is unset; status 1 prints `Download failed: <url>`.
  9. Find the platform's line: the first line whose name starts with `diskette_` and ends with `_<os>_<arch>.tar.gz`. Its name is the archive and its hash is the expected hash; the version is the name without `diskette_` and the suffix (a version holds no `_`). No such line prints `Release <version> has no archive for <os>/<arch>` when `DISKETTE_VERSION` is set and `The latest release has no archive for <os>/<arch>` when it is unset.
  10. Print `Downloading diskette <version> for <os>/<arch>`, download `https://github.com/lioneil/diskette/releases/download/v<version>/<archive>` into the temp directory (the same `fetch`, where status 2 or 1 prints `Download failed: <url>`).
  11. Hash it with `sha256sum` or `shasum -a 256`, first field. A different hash prints `Checksum mismatch: expected <expected>, got <actual>` and exits 1 (the trap deletes the download); an equal one prints `Checksum OK`.
  12. `tar -xzf <archive> -C <temp dir> diskette`.
  13. Install folder: `${DISKETTE_INSTALL_DIR:-$HOME/.local/bin}`. `mkdir -p` it, copy the binary to `<dir>/.diskette.new`, `chmod 755` it, then `mv -f` it to `<dir>/diskette`; the rename within one folder is atomic, so an old copy stays whole until the new one replaces it. Any of the three failing removes `<dir>/.diskette.new` and prints `Cannot write to <dir>: run again with DISKETTE_INSTALL_DIR set to a folder you own`, with the tools' own messages sent to `/dev/null`.
  14. Print `Installed <dir>/diskette`, then run `<dir>/diskette --version`, whose output is the fourth line; when it exits non-zero, print `<dir>/diskette did not run` and exit 1.
  15. When `case ":$PATH:" in *":<dir>:"*)` does not match, print `Add <dir> to your PATH to run diskette from anywhere.`.
- [x] **Step 2: Lint.** ShellCheck with no finding and no disabled check:

  ```
  docker run --rm -v "$PWD:/mnt" koalaman/shellcheck:stable install.sh
  ```

  When Docker cannot pull the image, say so in the report; the `test (ubuntu-latest)` check runs `shellcheck install.sh` on the pull request.
- [x] **Step 3: Parse with both shells.** Each prints nothing and exits 0:

  ```
  dash -n install.sh
  busybox sh -n install.sh
  ```

- [x] **Step 4: Commit.** `feat: add an install script for Linux and macOS`

### Task 2: install.ps1

**Kind:** peripheral (a script, same contract as `install.sh`)
**Breaking cases:** a second run over an existing install (reused state, targets the replace step); `irm | iex` from an open PowerShell window where an error must not close the window (the product's real entry point, targets `exit` in `Invoke-Expression`)

**Files:**

- Create: `install.ps1`

- [x] **Step 1: Write the script.** It runs on Windows PowerShell 5.1 and PowerShell 7. Order of work:
  1. A comment-based help block at the top (`.SYNOPSIS`, `.DESCRIPTION` with `DISKETTE_VERSION` and `DISKETTE_INSTALL_DIR`, default `%LOCALAPPDATA%\Programs\diskette`, `.EXAMPLE` with `irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex`), the same facts as the `install.sh` block.
  2. The whole body inside one script block, `& { ... }`, so a download cut short fails to parse and runs nothing, and so its variables stay out of the caller's session when it runs through `iex`.
  3. Settings at the start of the block, each for a quirk of Windows PowerShell 5.1: `$ErrorActionPreference = 'Stop'`; `$ProgressPreference = 'SilentlyContinue'` (the progress bar of `Invoke-WebRequest` slows a download many times over in 5.1, and the ticket asks for none); TLS 1.2 added to the protocols, since .NET Framework may default to TLS 1.0, which GitHub refuses:

     ```powershell
     [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
     ```

  4. Errors: each failure throws its message; one `try`/`catch` around the work writes `$_.Exception.Message` with `[Console]::Error.WriteLine` and then ends the run. Through `irm | iex` the code runs in the user's own session, where `exit` would close their PowerShell window, so the catch exits only when the script runs from a file:

     ```powershell
     if ($PSCommandPath) { exit 1 }
     ```

     A `finally` removes the temp directory.
  5. Platform: on PowerShell 7 off Windows (`$IsWindows -eq $false`), throw `Unsupported platform: run install.sh on Linux and macOS`. Architecture from `[System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture`: `X64` gives `amd64`, `Arm64` gives `arm64`, anything else throws `Unsupported platform: Windows <value>`.
  6. Temp directory: `Join-Path ([IO.Path]::GetTempPath()) ([IO.Path]::GetRandomFileName())`, created with `New-Item -ItemType Directory`.
  7. Version and checksums URL as `install.sh` steps 7 and 8 (one leading `v` removed, `releases/download/v<version>/checksums.txt` or `releases/latest/download/checksums.txt`, the base URL in one variable). Downloads use `Invoke-WebRequest -Uri <url> -OutFile <path> -UseBasicParsing`. An HTTP error is told from other failures by the status the exception carries, which both 5.1 (`WebException`) and 7 (`HttpResponseException`) expose as `$_.Exception.Response.StatusCode`; any status counts as an HTTP error, as `curl -f` does, and its absence means another failure. The messages are the same: `Release <version> was not found`, `No release was found`, `Download failed: <url>`.
  8. The platform's line in `checksums.txt` ends with `_windows_<arch>.zip`; the version and the two no-archive messages as `install.sh` step 9.
  9. Print `Downloading diskette <version> for windows/<arch>`, download the zip, compare `(Get-FileHash -Algorithm SHA256 <zip>).Hash.ToLowerInvariant()` with the expected hash: `Checksum mismatch: expected <expected>, got <actual>` or `Checksum OK`.
  10. `Expand-Archive -Path <zip> -DestinationPath <temp dir>\unpacked`.
  11. Install folder: `$env:DISKETTE_INSTALL_DIR`, else `Join-Path $env:LOCALAPPDATA 'Programs\diskette'`. Create it (`New-Item -ItemType Directory -Force`), copy `diskette.exe` to `<dir>\diskette.exe.new`; either failing throws `Cannot write to <dir>: run again with DISKETTE_INSTALL_DIR set to a folder you own`. Then put it in place in one step: `[IO.File]::Replace(<new>, <exe>, $null)` when `diskette.exe` exists, `[IO.File]::Move(<new>, <exe>)` when it does not. Windows locks a running `.exe`, so a failure here removes `diskette.exe.new` and throws `Cannot replace <exe>: close every running diskette and run again`.
  12. Print `Installed <exe>`, then run `& <exe> --version` and print its output; a non-zero `$LASTEXITCODE` throws `<exe> did not run`.
  13. When no entry of `$env:Path -split ';'`, with a trailing `\` trimmed, equals the folder (compared case-insensitively, as `-contains` does), print `Add <dir> to your PATH to run diskette from anywhere.`.

  Output goes to stdout through `Write-Output`, or `[Console]::Out.WriteLine` where a function's return value would swallow it; `Write-Host` fails the analyzer's `PSAvoidUsingWriteHost`. Functions take approved verbs and none of the state-changing verbs (`Install`, `New`, `Set`, `Remove`) that `PSUseShouldProcessForStateChangingFunctions` asks to support `-WhatIf`.
- [x] **Step 2: Lint.** PSScriptAnalyzer at its default rules with no finding and no suppression:

  ```
  docker run --rm -v "$PWD:/mnt" -w /mnt mcr.microsoft.com/powershell pwsh -NoProfile -Command "Install-Module PSScriptAnalyzer -Force -Scope CurrentUser; Invoke-ScriptAnalyzer -Path install.ps1 -EnableExit"
  ```

  When Docker cannot pull the image or the gallery is unreachable, say so in the report; the `test (windows-latest)` check runs the analyzer on the pull request.
- [x] **Step 3: Commit.** `feat: add an install script for Windows`

### Task 3: the checks and the release install jobs

**Kind:** peripheral (CI configuration)
**Breaking cases:** a final release tag, where the job leaves `DISKETTE_VERSION` unset and must get the release it just published as the latest one (targets the latest lookup); a second run in the same job (targets the replace step on every platform, including the locked-file path on Windows)

**Files:**

- Modify: `.github/workflows/ci.yml`
- Modify: `.github/workflows/release.yml`

- [x] **Step 1: Add the lint steps to `ci.yml`.** In the `test` job, after `Build`:

  ```yaml
      - name: Lint the install script
        if: runner.os == 'Linux'
        run: shellcheck install.sh

      - name: Lint the Windows install script
        if: runner.os == 'Windows'
        shell: pwsh
        run: Invoke-ScriptAnalyzer -Path install.ps1 -EnableExit
  ```

- [x] **Step 2: Add the `install` job to `release.yml`,** after `publish`, and extend the header comment with one sentence: the install jobs then run the install scripts against the published release on the same six platforms.

  ```yaml
    install:
      name: install (${{ matrix.target }})
      needs: publish
      strategy:
        fail-fast: false
        matrix:
          include:
            - { target: linux_amd64, runner: ubuntu-latest }
            - { target: linux_arm64, runner: ubuntu-24.04-arm }
            - { target: darwin_amd64, runner: macos-15-intel }
            - { target: darwin_arm64, runner: macos-latest }
            - { target: windows_amd64, runner: windows-latest }
            - { target: windows_arm64, runner: windows-11-arm }
      runs-on: ${{ matrix.runner }}
      timeout-minutes: 10
      steps:
        - uses: actions/checkout@v7

        - name: Install (Unix)
          if: runner.os != 'Windows'
          shell: bash
          run: |
            version="${GITHUB_REF_NAME#v}"
            case "$version" in *-*) export DISKETTE_VERSION="$version" ;; esac
            export DISKETTE_INSTALL_DIR="$RUNNER_TEMP/bin"
            sh < install.sh
            sh < install.sh
            test "$("$DISKETTE_INSTALL_DIR/diskette" --version)" = "diskette $version"

        - name: Install (Windows)
          if: runner.os == 'Windows'
          shell: powershell
          run: |
            $version = $env:GITHUB_REF_NAME.Substring(1)
            if ($version.Contains('-')) { $env:DISKETTE_VERSION = $version }
            $env:DISKETTE_INSTALL_DIR = Join-Path $env:RUNNER_TEMP 'bin'
            Get-Content -Raw install.ps1 | Invoke-Expression
            Get-Content -Raw install.ps1 | Invoke-Expression
            $printed = & (Join-Path $env:DISKETTE_INSTALL_DIR 'diskette.exe') --version
            if ($printed -ne "diskette $version") { throw "printed '$printed'" }
  ```

  `sh < install.sh` and `Get-Content -Raw | Invoke-Expression` feed the script the way `curl | sh` and `irm | iex` do. `shell: powershell` is Windows PowerShell 5.1, the oldest version the script supports. A pre-release is installed by its version, since `releases/latest` skips pre-releases; a release is installed as the latest one, as the README's command does.
- [x] **Step 3: Lint the workflows.** No output:

  ```
  ~/go/bin/actionlint .github/workflows/ci.yml .github/workflows/release.yml
  ```

- [x] **Step 4: Commit.** `ci: lint the install scripts and run them against each published release`

### Task 4: the README and the wiki

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: documentation; the User Testing Guide follows the README's commands.

**Files:**

- Modify: `README.md`
- Create: `docs/wiki/work/install-script.md`
- Modify: `docs/wiki/work/releases.md`

- [x] **Step 1: Rewrite the README's Installation section.** Replace the section's first paragraph (from `These steps build Diskette from source.` through `Clone the repository and install:`) with the text below, and keep everything after it, from the `git clone` block through the `sudo rm /usr/local/bin/diskette` block, as it is under the new subsection. The new opening, verbatim:

  ````markdown
  ## Installation

  On Linux and macOS, run:

  ```bash
  curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
  ```

  On Windows, run in PowerShell:

  ```powershell
  irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
  ```

  The script downloads the latest release for your system, checks it against the release's `checksums.txt` and installs `diskette` in `~/.local/bin`, or in `%LOCALAPPDATA%\Programs\diskette` on Windows. It changes no shell profile and no `PATH`, and when the folder is not on your `PATH`, it prints the folder to add. Run it again to upgrade.

  Two environment variables change what it does:

  - `DISKETTE_VERSION` installs that version, such as `0.1.0`, in place of the latest one.
  - `DISKETTE_INSTALL_DIR` installs in that folder.

  On Linux and macOS, set them on the `sh` side of the pipe:

  ```bash
  curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | DISKETTE_VERSION=0.1.0 sh
  ```

  On Windows, set them before the command:

  ```powershell
  $env:DISKETTE_INSTALL_DIR = "C:\Tools\diskette"
  irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
  ```

  To remove Diskette, delete what the script installed:

  ```bash
  rm ~/.local/bin/diskette
  ```

  ```powershell
  Remove-Item "$env:LOCALAPPDATA\Programs\diskette" -Recurse
  ```

  Each release's archives and its `checksums.txt` are also on the [releases page](https://github.com/lioneil/diskette/releases).

  ### Building from Source

  Building needs git, make, Go 1.26 and Node.js 22 (the version in `.nvmrc`) with npm. Clone the repository and install:
  ````

- [x] **Step 2: Write `docs/wiki/work/install-script.md`,** titled `# Install script`, in the shape of `docs/wiki/work/releases.md`. Sections and what each says:
  - A lead paragraph: `install.sh` (Linux and macOS, POSIX `sh`) and `install.ps1` (Windows PowerShell 5.1 and later) at the repository root; the README's commands read them from `main`, so a fix to a script reaches every new install without a release.
  - `## What the scripts do`: the steps as a numbered list (platform, `checksums.txt`, the archive, the hash check, the install by rename, `--version`, the `PATH` line), the two environment variables, and that the latest version comes from `releases/latest/download/checksums.txt`, which GitHub serves from the newest release that is no pre-release, with no API call and no rate limit.
  - `## How they are checked`: the lint steps in the `test` job of the pull request checks (ShellCheck on Linux, PSScriptAnalyzer on Windows), and the `install` jobs of `release.yml`, which run both scripts twice against every published release on the six platforms.
  - `## Test a change by hand`: run a branch's script on this machine against a published release, with a scratch install folder, then remove the folder:

    ```
    DISKETTE_VERSION=0.1.0-rc.3 DISKETTE_INSTALL_DIR="$(mktemp -d)" sh install.sh
    ```

    and the same from GitHub for a pushed branch, through the raw URL of the branch (`https://raw.githubusercontent.com/lioneil/diskette/refs/heads/<branch>/install.sh`), and that a pre-release always needs `DISKETTE_VERSION`. To run the script with no release at all, the page gives the local recipe of this plan's Phase 1 Manual (a `make release` binary in an archive, a `checksums.txt`, a `python3 -m http.server` folder and a copy of the script whose base URL points at it), as numbered steps with their commands.
- [x] **Step 3: Update `docs/wiki/work/releases.md`.** In `## How a release is built`, after the paragraph that ends `with a .zip extension on Windows.`, add:

  ```markdown
  After `publish`, six `install` jobs run the install scripts on the same six platforms against the published release: `install.sh` fed to `sh` on Linux and macOS, and `install.ps1` fed to `Invoke-Expression` in Windows PowerShell 5.1 on Windows. Each job runs the script twice, so the second run replaces the first install, and checks that the installed `diskette --version` prints the tag's version. A pre-release is installed by its version, since GitHub's latest release skips pre-releases; a release is installed as the latest one, as the README's command does. The release is already published when these jobs run, so a failure there leaves it in place: fix the script on `main`, which every new install reads. The install script's own page is [install-script.md](install-script.md).
  ```

  and in `## Cut a release`, step 3 reads: `Open the releases page and check that it lists the seven files, and that the six install jobs of the run passed.`
- [x] **Step 4: Commit.** `docs: show the install scripts in the README and the wiki`

### Task 4a: review fixes

**Kind:** peripheral (the scripts, the Windows install step and the docs)
**Breaking cases:** a second Windows install over the first (targets `File.Replace`, which failed on every upgrade); a missing release on Alpine (targets the BusyBox `wget` error line)

The whole-ticket review's findings, fixed in one dispatch. The findings file holds each one's proof and fix.

- [x] **C1** `install.ps1`: `[IO.File]::Replace` gets `[NullString]::Value` for the backup path, and the locked-file message is printed only for `IOException` and `UnauthorizedAccessException`.
- [x] **I1** `release.yml`, `Install (Windows)`: each of the two runs checks its own output, and the step fails when the fourth line is not the tag's version.
- [x] **I2, M4, M5** `install.sh` `fetch`: `curl` writes to stdout and the shell opens the file (a snap `curl` cannot open files in the host's `/tmp`); both tools' stderr goes to a file in the temp folder; only a 404 in it returns 2. `install.ps1`: only status 404 is a missing release.
- [x] **M1** `install.sh`: `tar` and `gzip` checked with the tools; the unpack prints `Cannot unpack <archive>`; `mktemp`'s own line discarded; the install folder resolved before any download, with the `HOME is not set` line.
- [x] **M2** both scripts remove the staged copy on every exit.
- [x] **M3** `install.sh --help` through a pipe prints the `Download install.sh` line and exits 1.
- [x] **M6** `install.sh`: on Darwin, `sysctl -in sysctl.proc_translated` of 1 picks arm64.
- [x] **M7** `install.ps1` unpacks with `[IO.Compression.ZipFile]::ExtractToDirectory`.
- [x] **M8** `install.ps1` resolves a relative install folder once, through `$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath`.
- [x] **M9** `install.ps1` reads the architecture from `PROCESSOR_ARCHITEW6432`, else `PROCESSOR_ARCHITECTURE` (`AMD64`, `ARM64`).
- [x] **M10** `README.md`: the Planned item "A one-line install script." removed.
- [x] **M11** the wiki copy: commands in fenced blocks, no `&&` chain, the server in the foreground of a second terminal, the three wording fixes, and no example version that is deleted later.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test for a script; the Manual below and the Phase 2 tag run drive it.
- [x] **Feature** · N/A: the same.
- [x] **Verification** · The ticket's Feature checklist for Linux (Components and styling, Empty, loading and error states, Documentation), proven by the Manual below. Result 2026-12-15: the implementer drove steps 1 to 15 before and after the review fixes, all as expected; the controller re-ran steps 4 to 7, 9, 10, 12 and 13 on the fixed script, plus the stock Alpine image against github.com (`No release was found`, one line) and `--help` piped and from a file, all as expected.

##### Manual

Run on this machine from the repository root, with `S=/tmp/claude-1000/s/558495406674/scratchpad/dev-0191`.

1. Build a stamped binary and lay out a release folder for version `0.1.0`, with `latest` pointing at it:

   ```
   S=/tmp/claude-1000/s/558495406674/scratchpad/dev-0191
   rm -rf "$S"
   mkdir -p "$S/srv/lioneil/diskette/releases/download/v0.1.0" "$S/srv/lioneil/diskette/releases/latest"
   VERSION=0.1.0 make release
   tar -czf "$S/srv/lioneil/diskette/releases/download/v0.1.0/diskette_0.1.0_linux_amd64.tar.gz" diskette LICENSE README.md
   cd "$S/srv/lioneil/diskette/releases/download/v0.1.0"
   sha256sum diskette_0.1.0_linux_amd64.tar.gz > checksums.txt
   cd -
   ln -s ../download/v0.1.0 "$S/srv/lioneil/diskette/releases/latest/download"
   make build
   ```

2. Serve it from a second terminal, in the foreground, and stop it with Ctrl+C after step 15 (an agent runs it as a background task of its own and stops it by its id). Back in the first terminal, list the temp folders that exist before the runs:

   ```
   python3 -m http.server 18191 --bind 127.0.0.1 --directory "$S/srv"
   ```

   ```
   ls -d "${TMPDIR:-/tmp}"/tmp.* > "$S/tmp.before" 2>/dev/null
   ```

3. Make a copy of the script that reads the local server:

   ```
   sed 's#https://github.com/lioneil/diskette/releases#http://127.0.0.1:18191/lioneil/diskette/releases#' install.sh > "$S/install.sh"
   ```

4. Install the latest version with `dash`, fed through a pipe as `curl | sh` does. Expect the four success lines, ending `diskette 0.1.0`, then `Add .../bin to your PATH to run diskette from anywhere.`, and exit 0:

   ```
   DISKETTE_INSTALL_DIR="$S/bin" dash < "$S/install.sh"
   ```

5. Run it again with BusyBox `sh` and `DISKETTE_VERSION=v0.1.0`. Expect the same lines, and `ls -a "$S/bin"` to list only `diskette`:

   ```
   DISKETTE_VERSION=v0.1.0 DISKETTE_INSTALL_DIR="$S/bin" busybox sh "$S/install.sh"
   ls -a "$S/bin"
   ```

6. Run it with the install folder on `PATH`. Expect four lines and no `Add` line:

   ```
   PATH="$S/bin:$PATH" DISKETTE_INSTALL_DIR="$S/bin" dash "$S/install.sh"
   ```

7. Run it in a BusyBox-only environment, which has `wget` and no `curl`, as Alpine does. Expect the four success lines:

   ```
   mkdir -p "$S/bb"
   busybox --install -s "$S/bb"
   env -i HOME="$HOME" PATH="$S/bb" DISKETTE_INSTALL_DIR="$S/bin-bb" "$S/bb/sh" "$S/install.sh"
   ```

8. Remove `wget` from that environment and run it with `dash`, since BusyBox `sh` runs its own `wget` applet whatever `PATH` holds. Expect `curl or wget is required` on stderr and exit 1:

   ```
   rm "$S/bb/wget"
   env -i HOME="$HOME" PATH="$S/bb" DISKETTE_INSTALL_DIR="$S/bin-bb" /usr/bin/dash "$S/install.sh"; echo "exit $?"
   ```

9. Ask for a version that does not exist. Expect `Release 9.9.9 was not found` and exit 1:

   ```
   DISKETTE_VERSION=9.9.9 DISKETTE_INSTALL_DIR="$S/bin" dash "$S/install.sh"; echo "exit $?"
   ```

10. Break the checksum. Expect `Checksum mismatch: expected 000..., got <the real hash>`, exit 1, and `$S/bin-new` holding no file:

    ```
    cp "$S/srv/lioneil/diskette/releases/download/v0.1.0/checksums.txt" "$S/checksums.good"
    sed -i 's/^[0-9a-f]*/0000000000000000000000000000000000000000000000000000000000000000/' "$S/srv/lioneil/diskette/releases/download/v0.1.0/checksums.txt"
    DISKETTE_INSTALL_DIR="$S/bin-new" dash "$S/install.sh"; echo "exit $?"
    ls -a "$S/bin-new" 2>&1
    cp "$S/checksums.good" "$S/srv/lioneil/diskette/releases/download/v0.1.0/checksums.txt"
    ```

11. Pretend to be FreeBSD with a `uname` stand-in. Expect `Unsupported platform: FreeBSD amd64` and exit 1:

    ```
    mkdir -p "$S/fake"
    printf '#!/bin/sh\ncase "$1" in -s) echo FreeBSD ;; -m) echo amd64 ;; esac\n' > "$S/fake/uname"
    chmod +x "$S/fake/uname"
    PATH="$S/fake:$PATH" dash "$S/install.sh"; echo "exit $?"
    ```

12. Install where this user cannot write. Expect `Cannot write to /usr/local/bin: run again with DISKETTE_INSTALL_DIR set to a folder you own` and exit 1, and no `/usr/local/bin/.diskette.new`:

    ```
    DISKETTE_INSTALL_DIR=/usr/local/bin dash "$S/install.sh"; echo "exit $?"
    ls -a /usr/local/bin | grep diskette
    ```

13. Ask the real GitHub for the latest release, which does not exist yet. Expect `No release was found` and exit 1:

    ```
    DISKETTE_INSTALL_DIR="$S/bin-gh" dash install.sh; echo "exit $?"
    ```

14. Print the help, then pass an unknown option. Expect the comment block's text, then `Unknown option: --force` and exit 1:

    ```
    sh install.sh --help
    sh install.sh --force; echo "exit $?"
    ```

15. Check that the runs left no temp directory (expect no output from `comm`), then stop the server and remove the scratch folder:

    ```
    ls -d "${TMPDIR:-/tmp}"/tmp.* 2>/dev/null | comm -13 "$S/tmp.before" -
    rm -rf "$S"
    ```

## Phase 2: the real release

The branch on GitHub: the pull request checks lint both scripts, and a pre-release tag runs the `install` jobs on all six platforms. This phase needs the user's go-ahead for the tag.

### Task 5: open the pull request

**Kind:** peripheral (GitHub)
**Breaking cases:** N/A: no code; the checks are the test.

- [x] **Step 1: Push the branch and open a draft pull request** with a body built from `.github/pull_request_template.md`, the title `feat: install Diskette with one script`, no ticket code and no angle brackets in the body.
- [x] **Step 2: Watch the checks.** All four pass, and the logs of `test (ubuntu-latest)` and `test (windows-latest)` show the two lint steps ran and passed:

  ```
  gh pr checks --watch
  ```

### Task 6: the pre-release

**Kind:** peripheral (GitHub)
**Breaking cases:** a second install over the first on each platform (targets the replace step, which the job runs).

- [x] **Step 1 (Needs the user): Push the tag `v0.1.0-rc.3` on the branch head,** after the user says go:

  ```
  git tag v0.1.0-rc.3
  git push origin v0.1.0-rc.3
  ```

- [x] **Step 2: Watch the run.** `build`, the six `smoke` jobs, `publish` and the six `install` jobs pass:

  ```
  gh run watch "$(gh run list --workflow release.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
  ```

  A failed `install` job: fix the script on the branch, commit, and ask the user for `v0.1.0-rc.4` on the new head.
- [x] **Step 3: Install the pre-release here from the branch's raw URL.** Expect the four success lines ending `diskette 0.1.0-rc.3`, then the `Add` line:

  ```
  curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/refs/heads/feature/DEV-0191-install-script/install.sh | DISKETTE_VERSION=0.1.0-rc.3 DISKETTE_INSTALL_DIR=/tmp/claude-1000/s/558495406674/scratchpad/rc3-bin sh
  rm -rf /tmp/claude-1000/s/558495406674/scratchpad/rc3-bin
  ```

- [x] **Step 4 (Needs the user): Delete the pre-release and its tag** after the user's Review, because the User Testing Guide installs `0.1.0-rc.3`, so the releases page holds only real versions. The user gave the go-ahead on 2026-12-15. The tag cannot be pushed again afterwards:

  ```
  gh release delete v0.1.0-rc.3 --yes --cleanup-tag
  git tag -d v0.1.0-rc.3
  ```

### Testing

- [x] **Unit** · N/A: no test, as in Phase 1.
- [x] **Feature** · N/A: the same.
- [x] **Verification** · The ticket's Feature checklist on all six platforms: the `install` jobs of the `v0.1.0-rc.3` run (macOS and Windows, both architectures, two runs each) and Task 6 Step 3 (the real download on this machine).

  Result 2026-12-15: pull request #143 passed `web` and `test` on ubuntu, macos and windows, and the two lint steps ran in the ubuntu and windows logs. Release run 49475876584 for `v0.1.0-rc.3` passed `build`, the six `smoke` jobs, `publish` and the six `install` jobs; each install log shows both runs printing `Checksum OK`, `Installed`, `diskette 0.1.0-rc.3` and the `Add` line, and the second Windows PowerShell 5.1 run replaced the first `diskette.exe`. Task 6 Step 3 printed the five lines here, exit 0, and the folder held only `diskette`.

##### Manual

1. Task 5 Step 2 and Task 6 Steps 2 and 3, with their expected results.

## User Testing Guide

*Rehearsed 2026-12-15: driven once, 0 steps corrected and re-driven.*
*Needs you: step 7 (optional, a Windows machine), or nothing. The pre-release `v0.1.0-rc.3` is published, and the branch is on GitHub.*

### Setup

1. Nothing to install. The Walkthrough downloads the branch's script from GitHub and installs into a scratch folder, so your own `~/.local/bin/diskette` stays as it is.

### Walkthrough

1. Install the pre-release from the branch, as a visitor would with the README's command once the branch is merged and `v0.1.0` is out:

   ```
   curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/refs/heads/feature/DEV-0191-install-script/install.sh | DISKETTE_VERSION=0.1.0-rc.3 DISKETTE_INSTALL_DIR="$HOME/diskette-try" sh
   ```

2. Expect these lines, with your home folder in place of `/home/ada`:

   ```
   Downloading diskette 0.1.0-rc.3 for linux/amd64
   Checksum OK
   Installed /home/ada/diskette-try/diskette
   diskette 0.1.0-rc.3
   Add /home/ada/diskette-try to your PATH to run diskette from anywhere.
   ```

3. Run the same command again. Expect the same lines: the second run replaces the first copy.
4. Ask for a version that does not exist, and expect `Release 9.9.9 was not found`:

   ```
   curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/refs/heads/feature/DEV-0191-install-script/install.sh | DISKETTE_VERSION=9.9.9 sh
   ```

5. Ask for the latest release, which does not exist until `v0.1.0` is published, and expect `No release was found`:

   ```
   curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/refs/heads/feature/DEV-0191-install-script/install.sh | DISKETTE_INSTALL_DIR="$HOME/diskette-try" sh
   ```

6. Read the README's Installation section on the branch: the install commands come first, and the source build follows under Building from Source.

   ```
   https://github.com/lioneil/diskette/blob/feature/DEV-0191-install-script/README.md#installation
   ```

7. Optional, on a Windows machine: in PowerShell, run the Windows script from the branch, and expect the same lines with `windows/amd64` and a `C:\Users\...` path:

   ```
   $env:DISKETTE_VERSION = "0.1.0-rc.3"
   irm https://raw.githubusercontent.com/lioneil/diskette/refs/heads/feature/DEV-0191-install-script/install.ps1 | iex
   ```

### Cleanup

1. Remove the scratch folder:

   ```
   rm -rf "$HOME/diskette-try"
   ```

2. After your sign-off, Claude deletes the pre-release and its tag, so the releases page holds only real versions:

   ```
   gh release delete v0.1.0-rc.3 --yes --cleanup-tag
   git tag -d v0.1.0-rc.3
   ```
