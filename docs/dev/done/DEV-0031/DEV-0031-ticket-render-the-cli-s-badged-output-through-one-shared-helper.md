---
title: Render the CLI's badged output through one shared helper
type: task
priority: Low
reporter: lioneil
created: 2026-10-29T22:30:14+08:00
updated: 2026-11-01T10:35:25+08:00
points: 2
sprint: SPRINT-0001
resolved: 2026-11-01T10:35:25+08:00
rank: 115712
---

Every place the CLI prints a styled line writes its own two branches: an ANSI badge when the stream is a terminal, a `warning:` or `error:` prefix when it is not. `report` in `internal/cli/root.go` badges errors, `announce` and the browser warning in `internal/cli/serve.go` badge INFO and WARN, and the badge colors are constants split across both files. The domain's warnings (`s.Warn` and the loop after it in `root.go`) print a plain `warning:` line even on a terminal, and `announce` checks whether stdout is a terminal before writing its warning to stderr. Move this into one small helper, for example `info`, `warn` and `fail` functions that take the writer, the message and an optional hint, and use it at every site, so a new command gets the same output without writing it again.

**Done when:** every `error:`, `warning:` and INFO line the CLI prints is written by the one helper, the domain's warnings get the WARN badge on a terminal, piped output is unchanged, and `go test ./...` passes.
