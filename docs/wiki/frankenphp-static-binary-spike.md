# FrankenPHP static binary spike

Measured on 2026-10-27 with `scripts/spike-measure.py`, in the `spike-static-build` workflow ([run 40549828435](https://github.com/lioneil/diskette/actions/runs/40549828435)) on GitHub-hosted `ubuntu-latest` and `macos-14` runners. The binary is Laravel 13 plus `laravel/mcp`, embedded with FrankenPHP's static builder.

| Measure | Linux x86_64 | macOS arm64 |
|---|---|---|
| Binary size (MB) | 143.6 | 161.4 |
| First run, unpacking the app (ms) | 792 | 265 |
| Median start of `tickets` (ms) | 248 | 217 |
| Median start after `artisan optimize` (ms) | 239 | 237 |
| Native `getcwd()` is the caller's directory | True | True |
| `ticket_search` over stdio MCP | True | True |

Extensions removed from `PHP_EXTENSIONS` to get a build: none.

Decision: no-go, because the macOS binary is 161.4 MB, over the 150 MB limit. Linux is within both limits (143.6 MB, 248 ms), and both platforms start `tickets` in under 300 ms.

Consequences for later work: the binary runs commands as `<binary> php-cli artisan <command>`, so the shipped CLI needs a launcher that maps `diskette list` to the `tickets` command, because artisan already defines `list`. `getcwd()` returned the caller's directory on both platforms, so `DISKETTE_CWD` is not needed.

Notes for the stack decision:

- Both binaries link libraries the app does not call directly (Kerberos, LDAP, GMP, c-ares, ngtcp2, nghttp3, Brotli, libssh2). The build does not set `PHP_EXTENSION_LIBS`, so `build-static.sh` uses the default extra-library list from FrankenPHP's `craft.yml`. Whether a shorter list brings macOS under 150 MB was not measured.
- The first Linux attempt failed while static-php-cli fetched the libiconv file list from `ftpmirror.gnu.org`, a redirector to random GNU mirrors (`no version parsed`). The same job passed on its re-run with no change.
