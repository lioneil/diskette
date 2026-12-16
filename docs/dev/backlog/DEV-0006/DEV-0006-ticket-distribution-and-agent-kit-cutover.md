---
title: Self-update and the agent-kit cutover
type: epic
priority: Medium
size: M
created: 2026-10-27T15:08:53+08:00
updated: 2026-11-18T17:27:17+08:00
rank: 38912
labels: [v1]
---

Child of DEV-0001 (spec: `docs/dev/done/DEV-0001/DEV-0001-spec-diskette.md`). Self-update with stable and nightly channels, then rewrite agent-kit's track skill and guidance against Diskette and stop shipping tracker.py from agent-kit's install.sh. Done when the spec's VP-8 passes.

Release builds, the install script and going public were split out into DEV-0173 on 2026-11-18, for v0.1.0. Self-update was split out on 2026-12-16 into DEV-0245 (the `self-update` command) and DEV-0246 (the notice that a newer release is out), and the nightly channel was dropped. This epic keeps the agent-kit cutover.

Once agent-kit detects `.diskette/` itself, delete this repo's `.agent-kit.md` (its `board: diskette` line is only there so agent sessions skip the tracker until then).
