---
title: Install Diskette with one script
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 5
parent: DEV-0173
created: 2026-11-26T19:20:46+08:00
updated: 2026-12-15T14:17:30+08:00
rank: 24549
sprint: SPRINT-0009
resolved: 2026-12-15T14:17:30+08:00
---

### Goal

**As someone who found Diskette on GitHub**, _I want to install the right binary for my machine with one command_, **so that** _I can run `diskette` without Go or Node and without picking a file from the releases page_.

### Need / Pain / Gain

After DEV-0190's release builds there are six archives per release, named by OS and architecture, and a person must pick the right one, check its hash by hand, unpack it and put it on their path. Most people will skip the hash check. A script does the four steps the same way every time and can refuse a download that does not match `checksums.txt`.

### Business Value

The README's install section (DEV-0084) is one line per platform, and a visitor reaches a working `diskette` in under a minute. DEV-0006's self-update replaces the binary this script installs, so both agree on the install location.

### Feature checklist

#### Settings entry

N/A: the script has no settings file. Its options are environment variables, listed under Documentation.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A: a script run in a terminal. It never prompts, so it works piped from `curl`.

#### Accessibility

Output is plain text lines with no color codes and no progress bar, so a screen reader and a log file read the same text. The error lines name the failed step and the next action.

#### Components and styling

N/A: no UI. Two scripts at the repository root, `install.sh` for Linux and macOS (POSIX `sh`) and `install.ps1` for Windows (PowerShell 5.1 and later). What each does:

- Detects the OS (`uname -s`: Linux or Darwin) and the architecture (`uname -m`: `x86_64` or `amd64` becomes `amd64`, `aarch64` or `arm64` becomes `arm64`). Any other value stops the script with `Unsupported platform: <uname output>`.
- Resolves the version: `DISKETTE_VERSION` when set (for example `0.1.0`; a leading `v` is dropped), else the latest release, read from the archive names in `https://github.com/lioneil/diskette/releases/latest/download/checksums.txt`, which GitHub serves from the newest release that is no pre-release, with no API token and no rate limit.
- Downloads `checksums.txt` and then `diskette_<version>_<os>_<arch>.tar.gz` (a `.zip` on Windows) from that release into a temp directory, using `curl` or `wget`, whichever exists.
- Checks the archive's SHA-256 against its line in `checksums.txt` with `sha256sum` or `shasum -a 256`. A mismatch deletes the download and exits 1 with the two hashes. A missing line exits 1.
- Unpacks `diskette` and installs it to `$DISKETTE_INSTALL_DIR`, default `$HOME/.local/bin` (`%LOCALAPPDATA%\Programs\diskette` on Windows), creating the folder when missing. An existing `diskette` there is replaced, so the script also upgrades.
- Makes no change to a shell profile, the registry or the user's path. When the install folder is not on `PATH`, the script prints the line to add.
- Runs `diskette --version` from the installed file and prints the result as proof.

The script is POSIX `sh`, passes `shellcheck`, and `install.ps1` passes `Invoke-ScriptAnalyzer`. Both lints run in the `test` job of the pull request checks, and an `install` job in `release.yml` runs both scripts twice against every published release on the six release platforms.

#### Responsive layout

N/A

#### Read-only board

N/A

#### Empty, loading and error states

The success output, on a machine with a path that includes the folder:

```
Downloading diskette 0.1.0 for linux/amd64
Checksum OK
Installed /home/ada/.local/bin/diskette
diskette 0.1.0
```

When the folder is not on `PATH`, a fifth line follows:

```
Add /home/ada/.local/bin to your PATH to run diskette from anywhere.
```

Errors go to stderr, one line each, exit code 1:

- `Unsupported platform: FreeBSD amd64`
- `Unsupported platform: run install.sh on Linux and macOS` (`install.ps1` run by PowerShell on another system)
- `Unknown option: --force` (`install.sh`)
- `curl or wget is required`
- `sha256sum or shasum is required`
- `tar and gzip are required` (`install.sh`)
- `Cannot create a temporary folder`
- `HOME is not set: run again with DISKETTE_INSTALL_DIR set to a folder you own` (`install.sh`)
- `Download install.sh and run sh install.sh --help to read its options` (`--help` given to a piped script)
- `Release 9.9.9 was not found` (the server answered 404)
- `No release was found` (no `DISKETTE_VERSION`, and the server answered 404: no published release)
- `Download failed: <url>` (any other download failure, an HTTP error other than 404 included)
- `Release 0.1.0 has no archive for linux/amd64`, or `The latest release has no archive for linux/amd64`
- `Checksum mismatch: expected <hash>, got <hash>`
- `Cannot unpack diskette_0.1.0_linux_amd64.tar.gz`
- `Cannot write to /usr/local/bin: run again with DISKETTE_INSTALL_DIR set to a folder you own`
- `Cannot replace C:\Users\ada\AppData\Local\Programs\diskette\diskette.exe: close every running diskette and run again` (`install.ps1`; Windows locks a running program)
- `/home/ada/.local/bin/diskette did not run` (the installed binary's `--version` failed)

A failed run leaves no partial `diskette` in the install folder: the script unpacks into the temp directory and moves the file last. An interrupted run also removes its staged copy (`.diskette.new`, `diskette.exe.new`).

#### Live updates

N/A

#### CLI, MCP and API parity

N/A: the script installs the CLI, and has no MCP tool or `/api/v1` route. DEV-0006's `diskette update` is the in-binary counterpart.

#### Bulk operations

N/A: one binary per run.

#### Documentation

The README's install section (DEV-0084) shows:

```
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
```

```
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

and lists `DISKETTE_VERSION` and `DISKETTE_INSTALL_DIR`. The install script becomes the README's first way to install, and today's source build stays under its own subsection, Building from Source, with the clone, `make install`, the `BINDIR` example and the `sudo install` route (the user's request on 2026-12-15). A short wiki page, `docs/wiki/work/install-script.md`, says how to test the scripts against a release. The top of each script holds a comment block with the same options, which `sh install.sh --help` prints.

### Out of Scope

- Homebrew, Scoop, winget, apt, Docker images and `go install` support.
- Verifying a signature or provenance attestation. Checksums protect against a corrupted download only, and a signed release is a later ticket.
- Changing the shell profile or the Windows path.
- Self-update from the installed binary (DEV-0006).
- Installing the `dsk` alias.

### Additional information

- Source: DEV-0173 work order, item 2, split out of DEV-0006 on 2026-11-18.
- Design: N/A, a command-line script with no UI.
- Related: DEV-0173 (epic), DEV-0190, release builds (the archive names and `checksums.txt` come from it), DEV-0084 (README install section), DEV-0006 (self-update).
- Decisions: `install.ps1` ships with `install.sh`, since the release builds cover Windows; the default folder is `$HOME/.local/bin`, which needs no `sudo`.
- Open questions: none.

### Amendments

- 2026-12-15, planning: the latest version changed from "read from the redirect of `https://github.com/lioneil/diskette/releases/latest`" to "read from the archive names in `releases/latest/download/checksums.txt`". That URL redirects to the newest published release's file and answers 404 when there is none, so the scripts need no redirect parsing, which Windows PowerShell 5.1 and BusyBox `wget` make hard, and one request less. Error lines added for the cases the ticket left unworded: no published release, a download failure, a missing platform line, a missing hash tool, an unknown option, a non-Windows PowerShell, a locked `diskette.exe` and a binary that does not run. `DISKETTE_VERSION` also accepts a leading `v`. The lints join the pull request checks, and `release.yml` gains an `install` job, since this machine runs neither macOS nor Windows and only a published release can be downloaded as a visitor does.
- 2026-12-15, review: error lines added for a missing `tar` or `gzip`, a failed temp folder, an unset `HOME`, `--help` on a piped script and a failed unpack, each of which printed another tool's lines or the wrong message. Only a 404 now reads as a missing release; any other HTTP error, such as a GitHub outage, prints `Download failed`. The tools' own error lines go to a file in the temp folder, so BusyBox `wget` also prints one line and reports a missing release by name. `install.ps1` reports a locked `diskette.exe` only for the errors a locked file raises, and any other error prints its own message. Through `irm | iex` an error prints its line and returns, leaving the user's window open; run from a file, it exits 1. On a Mac, a shell under Rosetta gets the arm64 build. `install.ps1` reads the architecture from `PROCESSOR_ARCHITEW6432` and `PROCESSOR_ARCHITECTURE`, which every .NET version has, and unpacks with `ZipFile`, which draws no progress bar.
