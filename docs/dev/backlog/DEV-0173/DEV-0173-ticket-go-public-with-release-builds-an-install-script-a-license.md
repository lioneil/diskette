---
title: Go public with release builds, an install script, a license and CI on every push
type: epic
priority: Medium
reporter: lioneil
labels: [v1]
created: 2026-11-18T17:27:01+08:00
updated: 2026-11-18T17:27:17+08:00
---

### Goal

**As someone who finds Diskette**, _I want to download a release binary for my operating system, install it with one script and read its license_, **so that** _I can use Diskette without building it from source_. This epic is v0.1.0, from the release scope the user set on 2026-11-05.

### Need / Pain / Gain

The repository is private and has no LICENSE file. The `release` target in the `Makefile` builds with `-ldflags "-s -w"` and stamps no version into the binary. CI (`.github/workflows/ci.yml`) runs only on `workflow_dispatch` and `workflow_call`, on `ubuntu-latest`, because the private repo's Actions minutes ran out.

### Business Value

People outside this repository can install and use Diskette, and v1.0.0's self-update (DEV-0006) has release builds to update from.

### Work order

Items 1 to 3 are not yet tickets. They come from DEV-0006, split out on 2026-11-18, and become tickets when this epic is planned into a sprint.

1. CI release builds of the static binary for Linux, macOS and Windows, with the version stamped into the binary. Done when VP-7 of the DEV-0001 spec passes.
2. An install script.
3. License the code (GPL is the current choice), make the repo public, and run CI on every push and pull request on Linux, macOS and Windows, with those three checks required in `.github/rulesets/main.json`.
4. DEV-0084: Better README content (2)
5. DEV-0068: Keep local ticket folders out of git with a .gitignore in the tickets folder (3)
6. DEV-0024: Default the acting identity to the git user, then the machine user (not pointed)

5 points so far, across the 2 pointed tickets.

### Related

- DEV-0006: Self-update and the agent-kit cutover, the v1.0.0 half of the distribution work.
- DEV-0070: Set up Dependabot and clear the web toolchain's npm audit findings (done), the audit the release scope named for going public.
- DEV-0001: the spec at `docs/dev/done/DEV-0001/DEV-0001-spec-diskette.md`, with VP-7.
