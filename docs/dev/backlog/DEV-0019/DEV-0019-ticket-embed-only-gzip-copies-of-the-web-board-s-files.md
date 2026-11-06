---
title: Embed only gzip copies of the web board's files
type: task
priority: Low
created: 2026-10-28T23:45:56+08:00
updated: 2026-10-28T23:46:07+08:00
rank: 46080
---

The binary embeds two compressed copies of every web board file, Brotli and gzip, plus a raw `index.html`: 1.64 MB in all. Keeping only the gzip copies saves about 0.76 MB (the release binary goes from 13.9 MB to about 13.1 MB). Brotli files are about 13% smaller (759 KB against 877 KB on the current build), but over loopback that difference does not show in page loads, and a Brotli-only build would need a third-party Brotli decoder for clients that do not ask for `br`, which costs most of what it saves. Gzip is understood by every browser and tool, and the server already inflates the gzip copy for the rare client that asks for neither. Follows from [DEV-0004](../../done/DEV-0004/DEV-0004-ticket-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md).

Changes: `web/scripts/compress.mjs` stops writing `.br`; `internal/httpserver/assets.go` stops looking for `.br` and serves `.gz` to clients that accept gzip, inflating it for the rest, with its tests updated; DEV-0004's spec drops "Brotli first" from serving the assets and from VP-7.

**Done when:** `web/dist` holds no `.br` file, a hashed asset requested with `Accept-Encoding: br, gzip` returns `Content-Encoding: gzip` with the immutable header, a request with no `Accept-Encoding` returns the plain file, `go test -count=1 ./...` passes, and `make release` reports the smaller binary.
