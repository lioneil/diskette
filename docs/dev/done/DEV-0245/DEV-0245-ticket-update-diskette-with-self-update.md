---
title: Update diskette with self-update
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 5
created: 2026-12-16T10:00:08+08:00
updated: 2026-12-16T23:47:49+08:00
links: {relates: [DEV-0006]}
sprint: SPRINT-0010
resolved: 2026-12-16T23:47:49+08:00
rank: 224256
---

### Goal

**As a Diskette user**, _I want `diskette self-update` to replace my binary with the latest release_, **so that** _I can upgrade without finding and running the install command again_.

### Need / Pain / Gain

Since `v0.1.0`, the only way to upgrade is to run the README's install command again. A user who installed weeks ago has to remember where the command is, and on Windows paste a PowerShell line. One command that does what the install script does, with the same checksum check, makes an upgrade a habit.

### Business Value

Users stay on current releases, so fixes reach them and bug reports come from recent versions.

### Approach

- `diskette self-update` reads the latest release's `checksums.txt` (`releases/latest/download/checksums.txt`), as `install.sh` does, and takes the version from this platform's archive name in it; `diskette self-update --version 0.2.0` reads `releases/download/v0.2.0/checksums.txt`, which also installs a release candidate such as `0.2.0-rc.1` or an older release.
- When the installed version is the one asked for, it prints `diskette 0.1.0 is already the latest release` and exits 0, and downloads no archive. Without `--version`, a running version newer than the latest release (a release candidate) is left as it is, with a line saying so.
- Otherwise it downloads this platform's archive (`diskette_<version>_<os>_<arch>`, `.tar.gz`, or `.zip` on Windows) and `checksums.txt` from the release, checks the archive's SHA-256 against `checksums.txt`, unpacks the binary and replaces the running one at its own path (`os.Executable`, links resolved), then prints `Updated diskette 0.1.0 to 0.2.0`.
- The replacement is atomic: the new binary is written beside the old one and renamed over it. On Windows, where a running `.exe` cannot be overwritten, the old one is renamed aside to `diskette.exe.old` first, and any later diskette run removes it, ignoring a failure while an old process still has it open.
- A build that is not a release (`Version` is `dev` in `internal/cli/root.go`) refuses with `error: this diskette was built from source` and a hint to run `git pull` and `make build`.
- A folder it cannot write to refuses before downloading, naming the folder, the same way `install.sh` refuses with `Cannot write to <dir>`.
- A `serve` or `mcp` already running keeps the old binary until it restarts, and the success line ends with a hint to restart them. DEV-0255 then restarts the background boards and the tray itself.

### Acceptance Criteria

1. With an older release installed, `diskette self-update` installs the latest release at the same path, and `diskette --version` then prints it.
2. `diskette self-update --version <v>` installs that release, a release candidate included.
3. With the latest release installed, it prints that it is already the latest and downloads no archive.
4. An archive whose checksum does not match `checksums.txt` is refused, and the installed binary is unchanged.
5. A source build and an unwritable folder are refused with an `error:` and a `hint:` line, before any download.
6. It works on Linux, macOS and Windows, on amd64 and arm64: on each platform, the release workflow's install job runs the newly installed release's `self-update --version` with the previous release, and checks the version the replaced binary prints. The first release with the command uses `0.1.0`.

### Feature checklist

#### Settings entry

N/A: the command takes its version as a flag, and nothing about it is stored.

#### Keyboard shortcut

N/A: a CLI command.

#### Context menu entry

N/A: a CLI command.

#### Keyboard navigation

N/A: a CLI command.

#### Accessibility

N/A: a CLI command. Its output is plain lines with no color that carries meaning.

#### Components and styling

N/A: no board change.

#### Responsive layout

N/A: no board change.

#### Read-only board

N/A: the board has no update action.

#### Empty, loading and error states

The CLI's error format (`error:` and `hint:` lines, exit 1) covers: no network or GitHub unreachable, no release for the asked version, no archive for this platform, a checksum that does not match (nothing is replaced), a folder it cannot write to, and a source build.

#### Live updates

N/A: the command changes the binary, and no ticket file.

#### CLI, MCP and API parity

CLI only: replacing the binary is a user's decision at their terminal, so no MCP tool and no `/api/v1` route offer it.

#### Bulk operations

N/A: one binary per machine.

#### Documentation

`diskette self-update --help`, the README's Installation section (how to upgrade) and its Commands table, and `docs/wiki/work/releases.md`.

### Out of Scope

- The daily notice that a newer release is out (DEV-0246).
- Restarting running boards and the tray after the update (DEV-0255).
- A nightly channel.
- Updating a copy installed by a package manager, which no package manager ships yet.
- The agent-kit cutover, which stays in DEV-0006.

### Additional information

- Source: the user's request in the session of 2026-12-16, after `v0.1.0` shipped.
- Design: N/A, a CLI command.
- Related: DEV-0006 (where self-update was planned), DEV-0190 (release builds), DEV-0191 (the install scripts), DEV-0246, DEV-0251 (the same rename aside in `install.ps1`), DEV-0255.
- Open questions: none.
