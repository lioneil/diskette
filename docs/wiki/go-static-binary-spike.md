# Go static binary spike

Decision (2026-10-27): Diskette is written in Go. The spec's Stack and Code layout sections describe the result.

The same spike as the [FrankenPHP static binary spike](frankenphp-static-binary-spike.md), written in Go: `diskette list` scans `docs/dev`, writes the SQLite index and prints the table, and `diskette mcp` answers `ticket_search` over stdio. SQLite is `modernc.org/sqlite` (pure Go, so no C compiler is needed and every platform cross-compiles), and MCP is the official `modelcontextprotocol/go-sdk`. Each binary is built with `CGO_ENABLED=0 go build -trimpath -ldflags "-s -w"`.

Measured on 2026-10-27 with `scripts/spike-measure.py --go`, in the `spike-go-build` workflow ([run 40599019724](https://github.com/lioneil/diskette/actions/runs/40599019724)) on GitHub-hosted runners.

| Measure | Linux x86_64 | macOS arm64 | Windows x86_64 |
|---|---|---|---|
| Binary size (MB) | 12.0 | 11.5 | 12.1 |
| First run (ms) | 245 | 10 | 85 |
| Median start of `list` (ms) | 92 | 5 | 39 |
| Fixture listed | True | True | True |
| `ticket_search` over stdio MCP | True | True | True |

Start times on the shared runners vary between runs. The Linux medians in the two earlier runs of the same binary were 4 ms ([run 40597906057](https://github.com/lioneil/diskette/actions/runs/40597906057)) and 7 ms ([run 40598558485](https://github.com/lioneil/diskette/actions/runs/40598558485)), and the macOS medians were 6 ms and 8 ms. Windows was 42 ms and 38 ms, because process creation costs more there.

## Next to the PHP binary

| Measure | PHP, Linux | Go, Linux | PHP, macOS | Go, macOS | Go, Windows |
|---|---|---|---|---|---|
| Binary size (MB) | 143.6 | 12.0 | 123.7 | 11.5 | 12.1 |
| First run (ms) | 536 | 9 to 245 | 238 | 10 to 15 | 85 to 136 |
| Median start of the listing (ms) | 156 | 4 to 92 | 210 | 5 to 8 | 38 to 42 |

The PHP numbers are from [run 40574762869](https://github.com/lioneil/diskette/actions/runs/40574762869). No Windows PHP binary was built.

What the Go binary leaves out that the PHP one has: an HTTP server beyond the `net/http` code the MCP SDK already links, and framework code (routing, ORM, validation, queues). Adding an HTTP API and the embedded SPA adds the size of the built front-end assets plus a few MB of Go code.

## Found on the way

- Windows writes text files with CRLF line endings, and a frontmatter pattern that expects `\n` parses no fields from them: the ticket listed with an empty title and the default priority. The Go scanner now normalises line endings before parsing. The PHP `TicketScan` uses the same pattern and has the same gap.
- The go-sdk stdio server stops when stdin closes and drops requests still in flight. MCP clients keep stdin open for the session, so this only affected the measurement script, which now waits for each response before sending the next message.
