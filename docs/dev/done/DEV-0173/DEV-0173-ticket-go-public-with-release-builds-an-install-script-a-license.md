---
title: Go public with release builds, an install script, a license and CI on every push
type: epic
priority: Medium
reporter: lioneil
labels: [v1]
created: 2026-11-18T17:27:01+08:00
updated: 2026-12-25T14:22:57+08:00
rank: 164864
resolved: 2026-12-25T14:22:57+08:00
---

### Goal

**As someone who finds Diskette**, _I want to download a release binary for my operating system, install it with one script and read its license_, **so that** _I can use Diskette without building it from source_. This epic is v0.1.0, from the release scope the user set on 2026-11-05.

### Need / Pain / Gain

The repository is private and has no LICENSE file. The `release` target in the `Makefile` builds with `-ldflags "-s -w"` and stamps no version into the binary. CI (`.github/workflows/ci.yml`) runs only on `workflow_dispatch` and `workflow_call`, on `ubuntu-latest`, because the private repo's Actions minutes ran out.

### Business Value

People outside this repository can install and use Diskette, and v1.0.0's self-update (DEV-0006) has release builds to update from.

### Work order

Items 1 to 3 came from DEV-0006, split out on 2026-11-18, and were filed as tickets on 2026-11-26. DEV-0189 makes the repository public as its last step, after DEV-0084's README is in, and DEV-0190's arm runners need the public repository.

1. DEV-0189: Run CI on three OSes and go public (5)
2. DEV-0190: Publish release builds with the version (5), blocked by DEV-0189. Done when VP-7 of the DEV-0001 spec passes.
3. DEV-0191: Install Diskette with one script (5), blocked by DEV-0190
4. DEV-0084: Better README content (3)
5. DEV-0068: Keep local ticket folders out of git with a .gitignore in the tickets folder (3)
6. DEV-0024: Default the acting identity to the git user, then the machine user (3)

24 points across the 6 tickets.

### Related

- DEV-0006: Self-update and the agent-kit cutover, the v1.0.0 half of the distribution work.
- DEV-0070: Set up Dependabot and clear the web toolchain's npm audit findings (done), the audit the release scope named for going public.
- DEV-0001: the spec at `docs/dev/done/DEV-0001/DEV-0001-spec-diskette.md`, with VP-7.
