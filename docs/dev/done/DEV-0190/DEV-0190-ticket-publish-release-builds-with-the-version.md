---
title: Publish release builds with the version
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 8
parent: DEV-0173
created: 2026-11-26T19:20:46+08:00
updated: 2026-12-15T11:42:28+08:00
links: {blocks: [DEV-0191]}
rank: 24523
sprint: SPRINT-0009
resolved: 2026-12-15T11:42:28+08:00
---

### Summary

Build the static `diskette` binary for Linux, macOS and Windows on amd64 and arm64 in CI when a version tag is pushed, stamp the version into it so `diskette --version` prints it, and publish the archives and their checksums as a GitHub release. Today the `release` target in the `Makefile` builds one binary for the host with `-ldflags "-s -w"` and no version, and no workflow publishes anything, so nobody outside this checkout can get a binary. This is item 1 of DEV-0173, and DEV-0006's self-update needs these releases to update from.

### Impact

- People who find Diskette can download a binary for their platform without Go or Node installed.
- The install script (DEV-0191) and DEV-0006's self-update read the release assets this ticket publishes, so their names and the `checksums.txt` format are fixed here.
- A new workflow, `.github/workflows/release.yml`, and a new `.goreleaser.yaml` at the repository root. No existing workflow changes.

### Approach

- Version variable: add `var Version = "dev"` to `internal/cli/root.go` (package `github.com/lioneil/diskette/internal/cli`), set `root.Version = Version` on the cobra command in `Execute`, and `root.SetVersionTemplate("diskette {{.Version}}\n")`. Cobra then adds `--version`; the root command has only the `--json` flag today (`root.PersistentFlags().BoolVar(&a.json, ...)`), so nothing clashes. A build with no stamp prints `diskette dev`.
- Stamp it with this flag, in the `Makefile`'s `release` target as well as in GoReleaser, so a local release build matches a CI one. The `Makefile` takes `VERSION ?= dev`:

  ```
  -ldflags "-s -w -X github.com/lioneil/diskette/internal/cli.Version=$(VERSION)"
  ```

- Tag `v0.1.0` stamps `0.1.0`: GoReleaser's `{{ .Version }}` is the tag without the leading `v`.
- GoReleaser, as the DEV-0001 spec's Architecture section decides ("Releases are built by GoReleaser for Linux, macOS and Windows on amd64 and arm64"). `.goreleaser.yaml` builds `./cmd/diskette` with `CGO_ENABLED=0` (the spec's Stack decision; `modernc.org/sqlite` is pure Go, so every target cross-compiles), `-trimpath`, and the ldflags above, for `linux`, `darwin` and `windows` on `amd64` and `arm64`: six binaries. The `before` hook runs the web build, which `web/embed.go` embeds with `//go:embed all:dist`.
- Archives, named with the project, version, OS and architecture:

  ```
  diskette_0.1.0_linux_amd64.tar.gz
  diskette_0.1.0_linux_arm64.tar.gz
  diskette_0.1.0_darwin_amd64.tar.gz
  diskette_0.1.0_darwin_arm64.tar.gz
  diskette_0.1.0_windows_amd64.zip
  diskette_0.1.0_windows_arm64.zip
  checksums.txt
  ```

  Each archive holds the `diskette` binary (`diskette.exe` on Windows), `LICENSE` and `README.md`. `checksums.txt` is SHA-256, one `HASH  FILE` line per archive, the format `sha256sum -c` reads.
- Notices: the release archives include a generated notices file, beside `LICENSE`, with the licenses of the Go modules that ship, the production npm packages and the OFL text of EB Garamond, from the list in `docs/wiki/work/third-party-licenses.md`.
- Workflow: `release.yml` runs on a pushed tag matching `v*`, with `contents: write`. A `build` job runs GoReleaser and uploads the archives as a workflow artifact, and a `publish` job creates the GitHub release from them once the smoke job passes, so a binary that fails VP-7 is never published. A pre-release tag such as `v0.1.0-rc.1` publishes as a pre-release.
- Smoke job, the spec's VP-7: one runner per platform, each with no Go, PHP or other runtime step. It downloads the archive for its platform and runs, in an empty temp directory:

  ```
  diskette --version
  diskette init --key ST --name Smoke
  diskette new "First ticket"
  diskette move ST-0001 todo
  diskette list
  ```

  The runners are `ubuntu-latest` and `ubuntu-24.04-arm` (Linux amd64 and arm64), `macos-15-intel` and `macos-latest` (macOS amd64 and arm64), `windows-latest` and `windows-11-arm` (Windows amd64 and arm64). The arm runners are free only for public repositories, so the first full run waits for the repository to be public (DEV-0189). `diskette --version` must print the tag without its `v`.
- Add a `release` section to `docs/wiki/work/` stating how to cut a release: tag `vX.Y.Z` on `main`, watch the workflow, check the release page.

- README: add a latest-release badge to the badge row, `https://img.shields.io/github/v/release/lioneil/diskette?include_prereleases`, linking to the releases page. The README has no CI badge, since CI runs only on pull requests.

### Done when

- [x] `diskette --version` prints `diskette dev` from `make build` and `diskette 0.1.0` from a build with `VERSION=0.1.0 make release`, checked by running both binaries.
- [x] A test in `internal/cli` runs `Execute` with `--version` and asserts the output line.
- [x] Pushing a `v*` tag runs `release.yml`, which builds the six archives above plus `checksums.txt`, and `sha256sum -c checksums.txt` passes on the downloaded files.
- [x] Each binary reports the tag's version with `--version` and was built with `CGO_ENABLED=0`: `file` or `ldd` on the Linux binaries shows a static executable.
- [x] VP-7 of the DEV-0001 spec passes: the smoke job runs `init`, `new`, `move` and `list` with each of the six binaries on a runner of its platform and exits 0 on all six.
- [x] A failing smoke job stops `publish`, so no release is created (shown once with a deliberately broken tag on a throwaway branch, then deleted).
- [x] The release page for the first tag lists the seven files and marks pre-release tags as pre-releases.
- [x] The release steps are written up in the wiki page, and the `release` target in the `Makefile` accepts `VERSION`.
