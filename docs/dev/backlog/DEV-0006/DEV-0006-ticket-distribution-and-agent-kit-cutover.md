---
title: Distribution and agent-kit cutover
type: feature
priority: Medium
size: M
created: 2026-10-27T15:08:53+08:00
updated: 2026-10-28T12:02:00+08:00
rank: 38912
---

Child of DEV-0001 (spec: docs/specs/DEV-0001-diskette.md). CI release builds of the static binary for Linux, macOS and Windows, an install script, self-update with stable and nightly channels, then rewrite agent-kit's track skill and guidance against Diskette and stop shipping tracker.py from agent-kit's install.sh. Going public is part of this ticket: license the code (GPL is the current choice), rewrite the README, make the repo public, and run CI again on every push and pull request on Linux, macOS and Windows, with those three checks required in `.github/rulesets/main.json`. Until then CI runs only by hand, on Linux, because the private repo's Actions minutes ran out. Done when the spec's VP-7 and VP-8 pass.

Once agent-kit detects `.diskette/` itself, delete this repo's `.agent-kit.md` (its `board: diskette` line is only there so agent sessions skip the tracker until then).
