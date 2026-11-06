---
title: Warn when a new ticket gets no reporter
type: task
priority: Low
reporter: lioneil
created: 2026-10-28T09:31:53Z
updated: 2026-10-28T09:31:53Z
rank: 44032
---

When the clone has no handle (an empty team, or no `whoami` match), `diskette new` writes the ticket with no `reporter` and says nothing, because `Create` drops the error from `Me` (`internal/domain/create.go`). Projects can now run with no `team.yml`, so this happens more often. Found in the review of DEV-0012.

**Done when:** `new` without a handle still creates the ticket and prints a `warning:` line naming the missing reporter and the command that sets one, with a testscript assertion for the warning.
