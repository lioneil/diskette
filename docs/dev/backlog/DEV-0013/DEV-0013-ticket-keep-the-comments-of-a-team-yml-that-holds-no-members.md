---
title: Keep the comments of a team.yml that holds no members
type: bug
priority: Low
reporter: lioneil
created: 2026-10-28T09:31:53Z
updated: 2026-10-28T09:31:53Z
rank: 41984
---

A `.diskette/team.yml` that holds only comments, such as `# people here`, loads as an empty team, and the first `diskette team add` rewrites the file without them (`internal/config/config.go`, `AddMember`). Found in the review of DEV-0012.

**Done when:** `team add` on a `team.yml` holding only comments keeps those comments above the new member, with a config test that writes such a file, adds a member and finds the comment still there.
