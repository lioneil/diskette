# FrankenPHP static binary spike

Superseded: this build passed the gate, but the same spike in Go was about ten times smaller and faster, so Diskette is written in Go. See the [Go static binary spike](go-static-binary-spike.md). The consequences listed below applied to the Laravel stack only.

Measured on 2026-10-27 with `scripts/spike-measure.py`, in the `spike-static-build` workflow ([run 40574762869](https://github.com/lioneil/diskette/actions/runs/40574762869)) on GitHub-hosted `ubuntu-latest` and `macos-14` runners. The binary is Laravel 13 plus `laravel/mcp`, embedded with FrankenPHP's static builder.

| Measure | Linux x86_64 | macOS arm64 |
|---|---|---|
| Binary size (MB) | 143.6 | 123.7 |
| First run, unpacking the app (ms) | 536 | 238 |
| Median start of `tickets` (ms) | 156 | 210 |
| Median start after `artisan optimize` (ms) | 151 | 210 |
| Native `getcwd()` is the caller's directory | True | True |
| `ticket_search` over stdio MCP | True | True |

Extensions removed from `PHP_EXTENSIONS` to get a build: none.

Decision: go, because both binaries are under the 150 MB limit (143.6 and 123.7 MB) and both start `tickets` in under 300 ms (156 and 210 ms).

Consequences for later work: the binary runs commands as `<binary> php-cli artisan <command>`, so the shipped CLI needs a launcher that maps `diskette list` to the `tickets` command, because artisan already defines `list`. `getcwd()` returned the caller's directory on both platforms, so `DISKETTE_CWD` is not needed.

## How the macOS binary got under the limit

The first measured build ([run 40549828435](https://github.com/lioneil/diskette/actions/runs/40549828435)) gave a 161.4 MB macOS binary. The macOS builds keep Go's debug info and symbol table, which the Linux builds do not have: the 154.9 MB build in the table below held 28.3 MB of `__DWARF` and a 123,389-entry symbol table, while `file` reports the Linux binary as stripped. Setting `SPC_CMD_VAR_FRANKENPHP_GO_LDFLAGS` to `-s -w` on the macOS build drops both, and the binary went to 123.7 MB.

Smaller cuts were measured on the way and left out, because the strip alone clears the limit:

| Change on top of the previous row | Linux (MB) | macOS (MB) |
|---|---|---|
| Default build | 143.6 | 161.4 |
| `PHP_EXTENSION_LIBS=brotli,watcher` and only the `caddy-cbrotli` Caddy module | 140.5 | 158.7 |
| Without the `curl` extension | 137.3 | 154.9 |

## Build reliability

- static-php-cli fetches libiconv's file list from `ftpmirror.gnu.org`, which redirects each request to a GNU mirror. One Linux build failed there with `no version parsed` and passed on a re-run.
- On macOS, static-php-cli downloads its prebuilt `pkg-config` as a GitHub release asset. Without a token that download failed twice in a row on the shared runner. The macOS build step now passes the job's `GITHUB_TOKEN`, which static-php-cli reads, and every build since has passed that step.
