# Say when a newer release is out

At most once a day, a diskette command run in a terminal asks GitHub which release is the latest, in a process of its own that delays nothing, and keeps the answer in the user's own database. While that release is newer than the running one, `diskette --version`, `diskette serve` and the board's About modal say so and name `diskette self-update`.

## Decisions

- **A separate process makes the request.** Most commands end within milliseconds, so a request inside the command would be cut off by its exit or would delay it. The command records the time and starts a hidden `diskette release-check` detached, as `diskette up` starts the board. A goroutine in the command was rejected: a user who runs only short commands would never get an answer.
- **The version comes from the latest release's `checksums.txt`,** read with `fetch` and `findRelease` as `diskette self-update` does, so the notice names only a release that has an archive for this platform. The GitHub REST API was rejected for the reason DEV-0245 gives, its limit of 60 requests an hour per address.
- **The answer is a row in `diskette.sqlite`,** the per-user database, whose write decides which of two commands started together makes the request. A separate file was rejected: it has no such decision.
- **The time is recorded before the request,** so a failed request is not repeated for 24 hours.
- **`diskette mcp`, `diskette self-update` and the hidden commands start no check.** An agent's process stays silent, and `self-update` asks for the latest release itself.

## User Stories

**US-1. As a Diskette user**, _I want `diskette --version` and `diskette serve` to say when a newer release is out_, **so that** _I know to update without watching the releases page_. Where: this ticket.

**US-2. As a user of the web board**, _I want the About modal to say it under the version_, **so that** _I see it without a terminal_. Where: this ticket.

**US-3. As a user on a slow or missing network**, _I want every command to run as fast as before_, **so that** _the check costs me nothing_. Where: this ticket.

**US-4. As a user who wants no network requests**, _I want to turn the check off_, **so that** _diskette contacts nothing_. Where: this ticket.

**US-5. As a script, a CI job or an agent**, _I want no notice in the output_, **so that** _nothing I read changes_. Where: this ticket.

**US-6. As a user who read the notice**, _I want one command that installs the release_, **so that** _updating is quick_. Where: exists: `internal/cli/selfupdate.go`.

## Acceptance Criteria

- AC-1: While the stored latest release is newer than the running version and stderr is a terminal, when `diskette --version` runs, diskette shall print `diskette <latest> is out: run diskette self-update` on stderr after the version. (US-1)
- AC-2: While the stored latest release is newer than the running version and stderr is a terminal, when `diskette serve` starts a board, diskette shall print the same notice on stderr once. (US-1)
- AC-3: While the stored latest release is newer than the running version, the About modal shall show `Diskette <latest> is out: run diskette self-update` under the version, read again each time the modal opens. (US-2)
- AC-4: When a command runs in a terminal and the last check started 24 hours ago or more, or never, diskette shall record the time and ask for the latest release once, in a process the command does not wait for. (US-1, US-3)
- AC-5: While the last check started less than 24 hours ago, diskette shall make no request. (US-3)
- AC-6: If the request fails or takes more than 10 seconds, then diskette shall print nothing and keep the stored answer. (US-3)
- AC-7: While the version is `dev`, or `CI` or `DISKETTE_NO_UPDATE_CHECK` is set to a value that is not empty, diskette shall make no request and show no notice, in the About modal too. (US-4, US-5)
- AC-8: While stderr is not a terminal, diskette shall make no request and print no notice. (US-5)
- AC-9: When `diskette mcp` runs, diskette shall make no request and print no notice. (US-5)
- AC-10: Diskette shall compare versions as semver, so that `0.2.0-rc.1` is older than `0.2.0`. (US-1)
- AC-11: If another process has the user database locked, then diskette shall skip the check and the `--version` notice within 200 milliseconds. (US-3)

## Design

### The stored answer

`internal/userdb` gains the table `release_check`, one row with the time the last check started and the latest release it found. `ClaimReleaseCheck(now, every)` records `now` and reports true when a check is due; a recorded time in the future counts as due, so a clock set back does not stop the checks. `SetLatestRelease` and `LatestRelease` write and read the version.

### The check and the notice

`internal/cli/releasecheck.go` holds both. `Execute` starts the check before the command runs and prints the notice after `--version`. Every failure is silent.

### The board

`/api/v1/meta` gains `newer_version`, the newer release or an empty string, which the server reads from the stored answer at each request. Opening the About modal fetches the meta again.

### Documentation

The README's Installation section describes the notice and `DISKETTE_NO_UPDATE_CHECK`, and `docs/wiki/work/releases.md` says when users hear about a release.

## Verification Plan

### VP-1: The notice (covers AC-1, AC-2, AC-3, AC-10)

- **Preconditions:** a build stamped with a version older than GitHub's latest release, a scratch config folder and a scratch project.
- **Expectations:** the second `--version`, `serve` and the About modal name the latest release; a build stamped with a newer version shows nothing.
- **Verified when:** the three places show the notice with the older build and none does with the newer one.

### VP-2: One quiet request a day (covers AC-4, AC-5, AC-6, AC-11)

- **Preconditions:** a build whose release address is a local server that counts requests, and one whose address does not answer.
- **Expectations:** many commands make one request in 24 hours, and an unreachable address delays and prints nothing.
- **Verified when:** the server's count is 1 after several commands and 2 after the recorded time is moved back 24 hours, and the commands take as long with the dead address as with the check turned off. With the database locked, `--version` ends within half a second.

### VP-3: Silence (covers AC-7, AC-8, AC-9)

- **Preconditions:** a stored newer release, and the counting server.
- **Expectations:** no notice and no request with either variable set, a `dev` build, stderr sent to a file, or `diskette mcp`.
- **Verified when:** each run prints no notice and leaves the count unchanged.

## Amendments

- 2026-12-22, implementation: AC-6 changed from "takes more than 2 seconds" to "takes more than 10 seconds". GitHub redirects the request twice, which took 2.7 seconds on the first real run, so a 2-second limit stored no answer. The request has its own process, so the longer limit delays nothing.
- 2026-12-22, review: AC-11 added. The check opened the database with the usual 5-second wait for a lock, which every command in a terminal would have inherited.
