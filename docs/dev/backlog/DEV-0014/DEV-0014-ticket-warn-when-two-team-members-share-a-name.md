---
title: Warn when two team members share a name
type: task
priority: Low
reporter: lioneil
created: 2026-10-28T09:31:53Z
updated: 2026-10-28T09:31:53Z
rank: 43008
---

`whoami` matches git's `user.name` against member names, and when two members share a name the first in `team.yml` wins without notice (`internal/domain/team.go`, `Me`). Found in the review of DEV-0012.

**Done when:** two members with the same name make the name match refuse with a hint to run `diskette whoami HANDLE` (or `team add` refuses a repeated name, whichever the design settles on), with a domain test for it.
