---
title: State what v1.0.0 keeps stable
type: task
priority: Medium
reporter: lioneil
labels: [v1]
points: 3
created: 2026-12-26T11:35:25+08:00
updated: 2026-12-26T11:35:25+08:00
---

### Summary

Write down what a user can rely on from v1.0.0: the ticket files, the commands and their `--json` output, the API and the MCP tools keep working through every 1.x release, or a change comes with a migration.

### Impact

- People who script Diskette, or keep years of tickets in it, know what can change and when.
- Later work has a rule to check itself against before it changes a file format or an output.

### Approach

- List each surface and say whether it is stable: the front matter keys and the folder layout, `.diskette/config.yml`, command names and flags, `--json` output, exit codes, `/api/v1`, and the MCP tool names and arguments. Say what is left out, such as the text meant for people, the look of the board and the index file.
- Say how a stable part changes: it is deprecated in one release with a warning, and removed in the next major version. A file format change comes with a `doctor --fix` step.
- Look over each surface before the promise is made, and fix the names that should not be kept for years.
- Test an upgrade of a project made with each earlier release.

### Done when

- [ ] A published wiki page states the promise, and the README links to it.
- [ ] Each surface was looked over, and every name to change has its own ticket or is changed.
- [ ] A project made with each release since v0.1.0 opens in the new version, `diskette check` finds no problem that the upgrade caused, and the result is written here.
- [ ] `docs/wiki/work/releases.md` has a step that checks a release against the promise.

### Out of Scope

- Support or fixes for old major versions.
