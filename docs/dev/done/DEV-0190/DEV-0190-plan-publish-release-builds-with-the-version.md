# Publish release builds with the version

**Goal:** Build the static `diskette` binary for Linux, macOS and Windows on amd64 and arm64 when a `v*` tag is pushed, stamp the tag's version into it so `diskette --version` prints it, smoke-test each binary on a runner of its platform, and publish the archives, `checksums.txt` and a third-party notices file as a GitHub release.

**Architecture:** Two phases. Phase 1 is local: a `Version` variable in the CLI with a test, a notices generator (`go-licenses` for the Go modules, a small Vite script for the npm packages the bundle holds), `.goreleaser.yaml`, `release.yml`, the wiki page and the README badge, ending with a GoReleaser snapshot build on this machine. Phase 2 is on GitHub: push the branch, open the draft pull request, and test the workflow with tags. Every tag push and every release or tag deletion needs the user's go-ahead in the session. The full test is the tag `v0.1.0-rc.1` on the branch head, since a tag push runs the workflow file of the tagged commit, so the whole chain runs before the merge.

**Tech stack:** Go 1.26, cobra, GoReleaser v2 (`goreleaser/goreleaser-action@v7`, GoReleaser pinned to v2.20.6), `github.com/google/go-licenses/v2@v2.0.1` (Apache-2.0, build-only, run with `go install` into a temporary `GOBIN`, so `go.mod` gains nothing), Vite 8.4.1 (Rolldown) for the npm side with no new dependency, GitHub Actions (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-go@v7`, `actions/upload-artifact@v7`, `actions/download-artifact@v8`), the `gh` CLI, `actionlint` in `~/go/bin`.

## Global constraints

- The user's go-ahead in the session is needed for every tag push, every release creation outside the workflow, and every release or tag deletion. Each of those steps is marked **Needs the user** and stops until the user says go.
- Nothing in `.github/workflows/ci.yml` changes. Job names of `ci.yml` stay `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)`.
- `THIRD-PARTY-NOTICES.txt` is generated during the release build and never committed. `go.mod`, `go.sum` and `web/package.json` gain no dependency.
- `release.yml` has `permissions: contents: read` for the workflow and `contents: write` on the `publish` job only.
- The release assets are exactly seven files: six archives and `checksums.txt`. The names are fixed because DEV-0191 and DEV-0006 read them:

  ```
  diskette_0.1.0_linux_amd64.tar.gz
  diskette_0.1.0_linux_arm64.tar.gz
  diskette_0.1.0_darwin_amd64.tar.gz
  diskette_0.1.0_darwin_arm64.tar.gz
  diskette_0.1.0_windows_amd64.zip
  diskette_0.1.0_windows_arm64.zip
  checksums.txt
  ```

- Commits are a Conventional Commits subject only, imperative, with no ticket code in a commit that changes source, and no trailer or attribution of any kind. No ticket code, phase or task label in a source file, workflow, config, script or wiki page.
- The hand-off runs no long suites and no linters (CLAUDE.md, Review phase). The tasks below run the lint of the one new web script and the Go tests of the one new test, since the web job and the test jobs of the pull request run them anyway.
- No em dash or en dash. No negative parallelism. No dead spatial metaphor in a file. US spelling. Never hard-wrap Markdown.

## Code grounding

Confidence notes: the tool behavior quoted below was proven by running each tool read-only against this repository with output in the scratchpad. The plan's code blocks themselves (the Go test, the YAML, the script logic) are untested until their task runs them; each task's own run is their check.

- Modify: `internal/cli/root.go`: `Execute` gets `root.Version = Version` and `root.SetVersionTemplate("diskette {{.Version}}\n")`, and the file gets `var Version = "dev"`.
  - Reuse: the existing `root` cobra command in `Execute`; the root has only the `--json` persistent flag and `SetFlagErrorFunc`, so cobra's own `--version` flag clashes with nothing. Rejected: a `version` subcommand, since the ticket's smoke contract is the flag.
  - Shared defaults: `Version` is new and read in one place. No caller spelled out a version before.
  - Tests: one case in `internal/cli/root_test.go`, core (the version string is the contract the smoke job and the self-update read). It mirrors `run` in `internal/cli/errors_test.go`, which calls `Execute` with the arguments and returns the code and both outputs.
  - Layers: the CLI and the MCP server. `internal/mcpserver.New` takes the version, which `internal/cli/mcp.go` and, through `EnableMCP`, `internal/cli/serve.go` pass from `Version`, so a client's `serverInfo.version` matches `--version`. The API and web board print no version; `internal/httpserver` has no version route and none is asked for.
- Create: `internal/cli/root_test.go`: the `--version` test.
  - Reuse: `run(t, args...)` in `internal/cli/errors_test.go`. No `root_test.go` exists today (`ls internal/cli` shows none).
  - Tests: the file is the test.
  - Layers: the CLI only.
- Modify: `Makefile`: `VERSION ?= dev` beside the other `?=` variables, and the `release` target's ldflags.
  - Reuse: the existing `release` target, `go build -trimpath -ldflags "-s -w" -o diskette ./cmd/diskette`. `make build` stays unstamped, so it prints `diskette dev`.
  - Shared defaults: `install` depends on `release`, so `make install` now stamps `dev` unless `VERSION` is given. That prints the same `diskette dev` as before the change, so no caller needs an edit. The README's `make release` example needs none either.
  - Tests: Done when item 1 runs both binaries (Task 1, Step 5).
  - Layers: none.
- Create: `scripts/notices.sh`: writes `THIRD-PARTY-NOTICES.txt`, the license text of everything the release binary and web bundle contain.
  - Reuse: `scripts/dev.sh` and `scripts/dev-seed.sh` are the existing shell scripts (bash, `set -euo pipefail`, a header comment). `docs/wiki/work/third-party-licenses.md` is the existing license inventory; its 24 Go rows marked `yes` equal the 24 module directories the tool finds (checked below), which is the cross-check Task 2 runs.
  - Tests: none, a build script (peripheral). Its output is checked by the counts in Task 2 and the archive listing in Task 6.
  - Layers: none; release tooling only.
- Create: `web/scripts/npm-licenses.mjs`: prints the license files of the npm packages the Vite build bundles.
  - Reuse: `web/scripts/compress.mjs` for style (Node built-ins, a header comment saying what it does, `fileURLToPath`); `web/vite.config.js` is loaded through Vite's `loadConfigFromFile`, so its aliases and the `clean-dist` plugin stay the single definition. Rejected: a `rollup-plugin-license` devDependency (a new package for a 60-line script) and the lockfile's production tree (272 packages, against 89 bundled, because `mermaid` lists optional engines that `vite.config.js` aliases to `web/stubs/mermaid-unavailable.js`).
  - Events and docs: a JSDoc `@param` and `@returns` on each function it declares, as the coding guide asks; `web/eslint.config.js` applies its `scripts/**` node globals to the file, and the lint run in Task 2 confirms the rest.
  - Tests: none, a build script (peripheral).
  - Layers: none.
- Modify: `.gitignore`: add `/THIRD-PARTY-NOTICES.txt` after `/releases`.
  - Reuse: the existing root-anchored entries (`/dist`, `/build`).
  - Layers: none.
- Create: `.goreleaser.yaml`: the six builds, archives, checksums and the two `before` hooks.
  - Reuse: no GoReleaser config exists. The build flags copy the `release` target's (`-trimpath`, `-s -w`); the web build hook is `make web`, the existing Makefile target that `web/embed.go`'s `//go:embed all:dist` needs.
  - Tests: the snapshot build of Task 6.
  - Layers: none.
- Create: `.github/workflows/release.yml`: `build`, `smoke` and `publish` jobs.
  - Reuse: `.github/workflows/ci.yml` for action versions, `defaults.run.shell: bash`, `timeout-minutes`, the `setup-node` block with `.nvmrc` and npm cache, and the `web-dist` artifact step style.
  - Tests: the rc tag run (Task 8) and the failing-smoke run (Task 9).
  - Layers: none.
- Create: `docs/wiki/work/releases.md`: how to cut a release.
  - Reuse: the shape of the other pages in `docs/wiki/work/` (`dependabot.md` is the closest, a short procedure page).
  - Tests: none, documentation.
  - Layers: none.
- Modify: `README.md`: the release badge in the badge row, after the `MCP` badge.
  - Reuse: the shields.io badges of the row. The row's License badge is the one linked badge; the new one links the same way.
  - Layers: none.
- Modify: `docs/wiki/work/third-party-licenses.md`: the npm table's Ships column and the `elkjs` bullet, matched to the Vite bundle.
  - Reuse: the bundled package list `web/scripts/npm-licenses.mjs` prints; `leftOut` in `web/vite.config.js` names the stubbed packages.
  - Tests: none, documentation.
  - Layers: none; documentation only.

## Traceability

The ticket has no user stories, so the table maps the ticket's Done when items.

| Done when | Task or check |
|---|---|
| `diskette --version` prints `diskette dev` from `make build` and `diskette 0.1.0` from `VERSION=0.1.0 make release` | Task 1, Step 5 |
| A test in `internal/cli` asserts the output line | Task 1, `internal/cli/root_test.go` |
| A `v*` tag runs `release.yml`, builds the six archives plus `checksums.txt`, and `sha256sum -c` passes on the downloaded files | Task 4, Task 6 (local), Task 8 Steps 4 and 5 |
| Each binary reports the tag's version and is static | Task 6 Step 3 (Linux amd64 locally), Task 8 Step 3 (all six, in the smoke job) |
| VP-7: the smoke job runs `init`, `new`, `move` and `list` on all six runners | Task 4, Task 8 Step 3 |
| A failing smoke job stops `publish`, shown once on a throwaway branch and tag | Task 9 |
| The release page lists the seven files and marks pre-release tags | Task 8 Steps 4 and 5 |
| Release steps in the wiki, and `make release` accepts `VERSION` | Task 1, Task 5 |

## Phase 1: Build the release locally

This phase changes the code and the config and ends with a GoReleaser snapshot build on this machine. It can be tested on its own: no tag, no push.

### Task 1: Print the version

**Kind:** core (the version string is the contract the smoke job and DEV-0006's self-update read)
**Breaking cases:** a build with no stamp must print `diskette dev` (targets a missing default, which would print `diskette ` with an empty version and make cobra drop the flag); the output must be exactly one line with a trailing newline and nothing on stderr (targets a version template written without its `\n`, which glues the next shell prompt onto the version).

**Files:**
- Modify: `internal/cli/root.go`
- Create: `internal/cli/root_test.go`
- Modify: `Makefile`

**Interfaces:**
- Consumes: `func Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int` in `internal/cli/root.go`, and the test helper `func run(t *testing.T, args ...string) (int, string, string)` in `internal/cli/errors_test.go` (returns the exit code, stdout, stderr).
- Produces: `var Version = "dev"` in package `github.com/lioneil/diskette/internal/cli`, overridden at link time with `-X github.com/lioneil/diskette/internal/cli.Version=VALUE`.

- [x] **Step 1: Write the test.** In `internal/cli/root_test.go`, `TestVersionFlagPrintsTheVersion` calls `run(t, "--version")` and asserts the code is 0, stdout is exactly `"diskette dev\n"` and stderr is empty. It reads the `Version` variable's default, so the case holds for a build with no stamp, which is how `go test` builds the package.
- [x] **Step 2: Add the variable and the flag.** In `internal/cli/root.go`, add above `Execute`:

  ```go
  // Version is the release version. A release build sets it with -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.1.0".
  var Version = "dev"
  ```

  and in `Execute`, after the `root := &cobra.Command{...}` literal, add `root.Version = Version` and `root.SetVersionTemplate("diskette {{.Version}}\n")`. Cobra adds `--version` (and `-v`) to the root when `Version` is non-empty; no existing flag is named `version` or `v`.
- [x] **Step 3: Run the test:**

  ```
  go test ./internal/cli -run TestVersionFlagPrintsTheVersion -v
  ```

  Expect `PASS`.
- [x] **Step 4: Stamp the Makefile.** Add `VERSION ?= dev` among the top `?=` variables with the comment `# The version a release build prints with --version; GoReleaser sets it from the tag.` and change the `release` target's build line to:

  ```
  	go build -trimpath -ldflags "-s -w -X github.com/lioneil/diskette/internal/cli.Version=$(VERSION)" -o diskette ./cmd/diskette
  ```

  (a tab starts the line). Keep the comment above the target and add that the build stamps `VERSION`.
- [x] **Step 5: Run both binaries.** Build with the plain target and with a version, and print each version:

  ```
  make build
  ./diskette --version
  VERSION=0.1.0 make release
  ./diskette --version
  ```

  Expect `diskette dev`, then `diskette 0.1.0`. Then restore the unstamped binary with `make build`, since `./diskette` is gitignored but other tasks run it.
- [x] **Step 6: Commit:**

  ```
  git add internal/cli/root.go internal/cli/root_test.go Makefile
  git commit -m "feat: add a --version flag stamped at build time"
  ```

### Task 2: Generate the third-party notices

**Kind:** peripheral (a release build script; the counts below are its check)
**Breaking cases:** a Go module that only a Windows or macOS build links (`github.com/inconshreveable/mousetrap` on Windows, `github.com/mattn/go-isatty` and `github.com/ncruces/go-strftime` off Linux) must appear in the file, because every archive includes the one file (targets a generator run for the host OS only, which would drop three licenses); an npm package that `package.json` lists but Rolldown leaves out of the module list (`vue`, a pure re-export) must still appear (targets a bundle-only scan that misses a direct dependency).

**Files:**
- Create: `scripts/notices.sh`
- Create: `web/scripts/npm-licenses.mjs`
- Modify: `.gitignore`
- Modify: `docs/wiki/work/third-party-licenses.md`

**Interfaces:**
- Produces: `scripts/notices.sh [OUTPUT]` writes `OUTPUT` (default `THIRD-PARTY-NOTICES.txt` in the repository root), exit 0, with warnings from the Go tool on stderr. `node scripts/npm-licenses.mjs` run in `web/` prints the npm section on stdout and the package count on stderr.

What the tools do, proven by running them against this repository with output in the scratchpad `/tmp/claude-1000/s/558495406674/scratchpad`:

- `go-licenses` v2.0.1, installed with `GOBIN=... go install github.com/google/go-licenses/v2@v2.0.1`. `GOOS=linux CGO_ENABLED=0 go-licenses save ./cmd/diskette --ignore github.com/lioneil/diskette --save_path DIR --force` wrote 22 files, and darwin and windows wrote 24 each. Without `--ignore github.com/lioneil/diskette` it copies the whole repository into `DIR` (27,000 files), so the flag is required. The union over the three systems is 25 files in 24 module directories. The 24 equal the 24 Go rows marked `yes` in `docs/wiki/work/third-party-licenses.md`. The saved files are mode 0444 (copied from the module cache), so a second `save` into the same directory fails with `Permission denied`; the script saves each system into its own directory and merges them by relative path. The tool prints `contains non-Go code` warnings for assembly files and `module github.com/lioneil/diskette has empty version`; both are harmless and exit code is 0. `go-licenses` does not report the Go standard library, so the script adds `$(go env GOROOT)/LICENSE` (BSD-3-Clause, `/home/lioneil/sdk/go/LICENSE` here) under its own heading.
- The Vite side: a plugin with `generateBundle(_options, bundle)` reading `chunk.moduleIds` for every chunk saw 1,448 module ids, of which the `node_modules` paths belong to 88 packages (`name@version`, so `marked` appears three times at 16.4.2, 17.0.6 and 18.4.0, and `d3-array` twice). The elk, cytoscape and katex packages are absent because `web/vite.config.js` aliases them to `web/stubs/mermaid-unavailable.js`, so the notices omit them; `docs/wiki/work/third-party-licenses.md` lists them as shipping, which is wider than the bundle (reported in the plan's hand-off, not changed here). `vue` is not in the list because Rolldown drops a module with no code of its own, so the script also adds every key of `package.json` `dependencies`, which gives 89. Loading the project config with `loadConfigFromFile`, removing the plugin named `clean-dist` and building with `build: { write: false }` wrote nothing under `web/dist`. `khroma` has no `license` field and a lowercase `license` file, so the script reads license files by name (`/^(licen[sc]e|copying|notice)/i`, files only) and fails when a package has none. The output was 175,824 bytes.
- EB Garamond is copied to `web/public/fonts/` by hand and referenced by URL in `web/src/styles/app.css`, so the bundle does not list it; the script reads `web/node_modules/@fontsource-variable/eb-garamond/LICENSE` (the SIL Open Font License 1.1 text) explicitly.

- [x] **Step 1: Write `web/scripts/npm-licenses.mjs`.** It follows the proven probe: load `web/vite.config.js` with `loadConfigFromFile({ command: 'build', mode: 'production' }, <path from import.meta.url>)`; collect `chunk.moduleIds` in a plugin's `generateBundle`; call `build({ ...config, configFile: false, logLevel: 'silent', plugins: [...config.plugins.filter(p => p.name !== 'clean-dist'), collector], build: { ...config.build, write: false } })`; turn each id containing `/node_modules/` into its package directory (the segment after the last `/node_modules/`, two segments when it starts with `@`, query string stripped); add `node_modules/<name>` for each key of `package.json` `dependencies`; sort; for each directory print `name version`, a line of 60 hyphens, and each license file's trimmed text; throw when a package has no license file. Run from `web/` (the paths are relative to the working directory, as `compress.mjs`'s are to its own file). JSDoc on each function.
- [x] **Step 2: Write `scripts/notices.sh`.** `#!/usr/bin/env bash`, `set -euo pipefail`, tab indentation and a header comment saying what it writes, as `scripts/dev.sh` has. It makes a temporary directory (`mktemp -d`, removed by `trap ... EXIT`), installs the tool with `GOBIN="$tmp/bin" go install github.com/google/go-licenses/v2@v2.0.1`, and runs `go mod download` once so the cross-system loads find every module. For each of `linux darwin windows` it runs `GOOS=$os CGO_ENABLED=0 "$tmp/bin/go-licenses" save ./cmd/diskette --ignore github.com/lioneil/diskette --save_path "$tmp/go-$os"`. It then writes `OUTPUT` in this order, each part under a heading line of equals signs: an intro (`Diskette is licensed GPL-3.0-only; see LICENSE. It includes the software below, each under its own license.`), the Go standard library (`$(go env GOROOT)/LICENSE`), the Go modules (each distinct relative directory across the three trees once, a `module path` line, a hyphen line and its files in path order), the npm packages (`(cd web && node scripts/npm-licenses.mjs)`), and EB Garamond (the package's `LICENSE`). Mirror the usage check of `scripts/dev.sh` (an `echo "usage: ..." >&2` and `exit 1` for more than one argument).
- [x] **Step 3: Ignore the output.** Add `/THIRD-PARTY-NOTICES.txt` to `.gitignore` after `/releases`.
- [x] **Step 4: Lint the new web script**, as the `web` job will:

  ```
  cd web
  npx eslint scripts/npm-licenses.mjs --max-warnings 0
  npx prettier --check scripts/npm-licenses.mjs
  npx cspell --no-progress scripts/npm-licenses.mjs
  ```

  Expect no output from `eslint`, `All matched files use Prettier code style!`, and `0 issues` from `cspell`. Fix the script, not the lint config, on a finding.
- [x] **Step 5: Run the generator into the scratchpad** (the repository root stays clean):

  ```
  scripts/notices.sh /tmp/claude-1000/s/558495406674/scratchpad/out/THIRD-PARTY-NOTICES.txt
  ```

  Expect exit code 0 and these facts about the file, each checked with a command:
  - `grep -c '^module ' FILE` prints 24, the number of `yes` Go rows in `docs/wiki/work/third-party-licenses.md`.
  - `grep -c '^module github.com/inconshreveable/mousetrap' FILE` prints 1 (the Windows-only module), and the `module` headings for `github.com/mattn/go-isatty` and `github.com/ncruces/go-strftime` are present.
  - The npm section holds 89 headings: `vue 3.5.44`, `khroma 2.1.0`, `dompurify 3.5.1` and three `marked` versions are each present, and `elkjs`, `katex` and `cytoscape` are absent.
  - The last section is the SIL Open Font License, the line `SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007` is present.
  - `git status --short` shows no `THIRD-PARTY-NOTICES.txt` and no change under `web/dist`.
- [x] **Step 6: Commit:**

  ```
  git add scripts/notices.sh web/scripts/npm-licenses.mjs .gitignore
  git commit -m "build: generate a third-party notices file for releases"
  ```
- [x] **Step 7: Match the license page to the bundle.** In `docs/wiki/work/third-party-licenses.md`, the npm table's Ships column reads `yes` for the whole production tree of the lockfile (272 packages), and the Licenses outside the list section says `elkjs` ships as the layout engine of the Mermaid diagrams. `leftOut` in `web/vite.config.js` aliases `elkjs`, `cytoscape`, its two layouts and `katex` to a stub, so the bundle holds the 89 packages `npm-licenses.mjs` lists. Set Ships to `yes` for those 89, to `not bundled` for the rest of the production tree, and keep `build only` for the dev entries; update the paragraph that defines Ships and the summary counts; and rewrite the `elkjs` bullet to say it is left out of the bundle, so its license does not apply to the binary. Commit:

  ```
  git add docs/wiki/work/third-party-licenses.md
  git commit -m "docs: mark only the bundled npm packages as shipping"
  ```

### Task 3: Configure GoReleaser

**Kind:** peripheral (release configuration, checked by the snapshot build in Task 6)
**Breaking cases:** the version stamped for a tag `v0.1.0-rc.1` must be `0.1.0-rc.1` (targets a template that keeps the `v`, which would fail the smoke job's comparison); the Windows archives must be `.zip` while the other four are `.tar.gz` (targets a missing format override).

**Files:**
- Create: `.goreleaser.yaml`

**Interfaces:**
- Consumes: `scripts/notices.sh [OUTPUT]` (Task 2), `make web` (the existing target that runs `npm ci && npm run build` in `web/`), `Version` in `internal/cli` (Task 1).
- Produces: in `dist/`, six archives named `diskette_VERSION_OS_ARCH.tar.gz` (`.zip` on Windows) and `checksums.txt`.

- [x] **Step 1: Write `.goreleaser.yaml`:**

  ```yaml
  version: 2

  project_name: diskette

  before:
    hooks:
      - make web
      - scripts/notices.sh THIRD-PARTY-NOTICES.txt

  builds:
    - id: diskette
      main: ./cmd/diskette
      binary: diskette
      env:
        - CGO_ENABLED=0
      goos: [linux, darwin, windows]
      goarch: [amd64, arm64]
      flags:
        - -trimpath
      ldflags:
        - -s -w -X github.com/lioneil/diskette/internal/cli.Version={{ .Version }}

  archives:
    - id: diskette
      formats: [tar.gz]
      format_overrides:
        - goos: windows
          formats: [zip]
      name_template: "{{ .ProjectName }}_{{ .Version }}_{{ .Os }}_{{ .Arch }}"
      files:
        - LICENSE
        - README.md
        - THIRD-PARTY-NOTICES.txt

  checksum:
    name_template: checksums.txt
    algorithm: sha256

  changelog:
    disable: true
  ```

  This is the config the scratchpad test ran, with the two hooks replaced by `echo` stand-ins in a throwaway module: `goreleaser check` validated it, `release --snapshot --clean` built six targets and the six archives named `diskette_0.0.0-SNAPSHOT-ccb224a_<os>_<arch>`, and after `git tag v0.1.0-rc.1`, `goreleaser release --clean --skip=publish` named them `diskette_0.1.0-rc.1_<os>_<arch>` and the binary printed `diskette 0.1.0-rc.1`. The Linux archive held `LICENSE`, `README.md`, `THIRD-PARTY-NOTICES.txt` and `diskette`; the Windows zip held the same with `diskette.exe`. `sha256sum -c checksums.txt` printed `OK` for all six, and `file` called the Linux amd64 binary `statically linked`. The snapshot run needed no `GITHUB_TOKEN`, and `release --skip=publish` ran with none too.
- [x] **Step 2: Validate it:**

  ```
  /tmp/claude-1000/s/558495406674/scratchpad/bin/goreleaser check
  ```

  Expect `1 configuration file(s) validated`. (If the binary is missing, install it first: `GOBIN=/tmp/claude-1000/s/558495406674/scratchpad/bin go install github.com/goreleaser/goreleaser/v2@v2.20.6`; GoReleaser is MIT licensed and only runs in CI and here.)
- [x] **Step 3: Commit:**

  ```
  git add .goreleaser.yaml
  git commit -m "build: add the GoReleaser configuration for release archives"
  ```

### Task 4: Add the release workflow

**Kind:** peripheral (CI configuration, checked by the tag runs of Phase 2)
**Breaking cases:** a tag with a hyphen (`v0.1.0-rc.1`) must publish as a pre-release and `v0.1.0` must not (targets a missing `case` on the tag); a Windows runner must unpack a `.zip` with PowerShell, since `tar` under `shell: bash` on `windows-latest` is GNU tar from Git for Windows (targets an extraction step that fails only there).

**Files:**
- Create: `.github/workflows/release.yml`

**Interfaces:**
- Consumes: the artifacts of Task 3 in `dist/`, and these runner labels: `ubuntu-latest`, `ubuntu-24.04-arm`, `macos-15-intel`, `macos-latest`, `windows-latest`, `windows-11-arm`. All six appear in `actions/runner-images`'s README, but the first tag run is what proves them for this repository.
- Produces: the workflow artifact `release-assets` (six archives and `checksums.txt`) and, on success, a GitHub release for the tag.

- [x] **Step 1: Write `.github/workflows/release.yml`:**

  ```yaml
  name: release

  # Runs when a version tag such as v0.1.0 or v0.1.0-rc.1 is pushed. The build job makes the archives, each smoke job runs one of them on a runner of its platform, and the publish job creates the GitHub release only when every smoke job passed.
  on:
    push:
      tags: ['v*']

  permissions:
    contents: read

  jobs:
    build:
      runs-on: ubuntu-latest
      timeout-minutes: 30
      defaults:
        run:
          shell: bash
      steps:
        - uses: actions/checkout@v7
          with:
            fetch-depth: 0

        - uses: actions/setup-node@v7
          with:
            node-version-file: .nvmrc
            cache: npm
            cache-dependency-path: web/package-lock.json

        - uses: actions/setup-go@v7
          with:
            go-version-file: go.mod

        - uses: goreleaser/goreleaser-action@v7
          with:
            distribution: goreleaser
            version: v2.20.6
            args: release --clean --skip=publish

        - name: Checksums
          run: sha256sum -c checksums.txt
          working-directory: dist

        - uses: actions/upload-artifact@v7
          with:
            name: release-assets
            path: |
              dist/*.tar.gz
              dist/*.zip
              dist/checksums.txt
            if-no-files-found: error
            retention-days: 7

    smoke:
      name: smoke (${{ matrix.target }})
      needs: build
      strategy:
        fail-fast: false
        matrix:
          include:
            - { target: linux_amd64, runner: ubuntu-latest }
            - { target: linux_arm64, runner: ubuntu-24.04-arm }
            - { target: darwin_amd64, runner: macos-15-intel }
            - { target: darwin_arm64, runner: macos-latest }
            - { target: windows_amd64, runner: windows-latest }
            - { target: windows_arm64, runner: windows-11-arm }
      runs-on: ${{ matrix.runner }}
      timeout-minutes: 10
      defaults:
        run:
          shell: bash
      steps:
        - uses: actions/download-artifact@v8
          with:
            name: release-assets
            path: assets

        - name: Unpack (Unix)
          if: runner.os != 'Windows'
          run: |
            mkdir bin
            tar -xzf "assets/diskette_${GITHUB_REF_NAME#v}_${{ matrix.target }}.tar.gz" -C bin

        - name: Unpack (Windows)
          if: runner.os == 'Windows'
          shell: pwsh
          run: |
            $version = $env:GITHUB_REF_NAME.Substring(1)
            Expand-Archive -Path "assets/diskette_${version}_${{ matrix.target }}.zip" -DestinationPath bin

        - name: Smoke test
          run: |
            exe="$PWD/bin/diskette"
            version="${GITHUB_REF_NAME#v}"
            cd "$(mktemp -d)"
            test "$("$exe" --version)" = "diskette $version"
            "$exe" init --key ST --name Smoke
            "$exe" new "First ticket"
            "$exe" move ST-0001 todo
            "$exe" list | grep -q 'ST-0001.*todo'

    publish:
      needs: smoke
      runs-on: ubuntu-latest
      timeout-minutes: 10
      permissions:
        contents: write
      env:
        GH_TOKEN: ${{ github.token }}
        GH_REPO: ${{ github.repository }}
      steps:
        - uses: actions/download-artifact@v8
          with:
            name: release-assets
            path: assets

        - name: Create the release
          run: |
            flags=()
            case "$GITHUB_REF_NAME" in *-*) flags+=(--prerelease) ;; esac
            gh release create "$GITHUB_REF_NAME" assets/* --verify-tag --title "$GITHUB_REF_NAME" --generate-notes "${flags[@]}"

        - name: Check the assets
          run: test "$(gh release view "$GITHUB_REF_NAME" --json assets --jq '.assets | length')" = 7
  ```

  The checks that cannot run locally (the Windows unpack and the `.exe` lookup through bash on Windows, where `"$PWD/bin/diskette"` resolves to `diskette.exe`) are what the first tag run proves.
- [x] **Step 2: Lint it:**

  ```
  ~/go/bin/actionlint
  ```

  Expect no output.
- [x] **Step 3: Confirm the action's inputs.** The latest goreleaser-action tag is `v7.3.0` (`gh api repos/goreleaser/goreleaser-action/releases/latest --jq .tag_name`), and its `action.yml` at `v7` takes `distribution`, `version` (default `~> v2`), `args` and `workdir`, which are the inputs the step uses.
- [x] **Step 4: Commit:**

  ```
  git add .github/workflows/release.yml
  git commit -m "ci: publish a release when a version tag is pushed"
  ```

### Task 5: Document the release steps and add the badge

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: a new page and one badge line.

**Files:**
- Create: `docs/wiki/work/releases.md`
- Modify: `README.md`

- [x] **Step 1: Write `docs/wiki/work/releases.md`**, with a short opening paragraph and these parts, in prose and fenced commands: how a release is built (the tag runs `release.yml`: GoReleaser builds six binaries, each runs the smoke commands on its own platform, and `publish` creates the release only when all six pass); **Cut a release**, numbered: make sure `main` has the commit and its checks pass, then tag and push it:

  ```
  git switch main
  git pull
  git tag v0.1.0
  git push origin v0.1.0
  ```

  then watch the run with `gh run watch`, then open the releases page and check it lists the seven files above; **Pre-releases**: a tag with a hyphen such as `v0.1.0-rc.1` publishes as a pre-release and the release page marks it so, and `--version` prints `0.1.0-rc.1`; **When a run fails**: a failed smoke job stops `publish`, so no release exists; fix the cause on a branch, delete the tag with `git push origin :refs/tags/v0.1.0` after `gh release delete` if a release was made, and tag again; **Build one locally**: `VERSION=0.1.0 make release` stamps the version into the one host binary, and `make build` prints `diskette dev`. Use plain full sentences with no fragments and no dash punctuation.
- [x] **Step 2: Add the badge** in `README.md`, in the row under the logo after the `MCP` badge:

  ```
  [![Latest release](https://img.shields.io/github/v/release/lioneil/diskette?include_prereleases)](https://github.com/lioneil/diskette/releases)
  ```

  The README has no CI badge (CI runs on pull requests only), and its Installation section stays as it is until the install script ticket changes it.
- [x] **Step 3: Commit:**

  ```
  git add docs/wiki/work/releases.md README.md
  git commit -m "docs: add the release steps and a release badge"
  ```

### Task 6: Build a snapshot with GoReleaser

**Kind:** peripheral (verification of Tasks 1 to 4 together)
**Breaking cases:** the notices must be inside each archive (targets a `files` entry that does not match the hook's output name, which would generate the file and leave it out); the working tree must stay clean after the build (targets a generated file that is not ignored, which fails GoReleaser's dirty check on a real tag).

- [x] **Step 1: Install GoReleaser v2** into the scratchpad if it is not there (see Task 3 Step 2).
- [x] **Step 2: Run the snapshot build** from the repository root. It runs both `before` hooks, so it takes a few minutes:

  ```
  /tmp/claude-1000/s/558495406674/scratchpad/bin/goreleaser release --snapshot --clean
  ```

  Expect `release succeeded`. A snapshot with no tag is named `0.0.0-SNAPSHOT-<short sha>` (the repository has no tags).
- [x] **Step 3: Check the output** in `dist/`:

  ```
  ls dist/*.tar.gz dist/*.zip dist/checksums.txt
  (cd dist && sha256sum -c checksums.txt)
  tar -tzf dist/diskette_*_linux_amd64.tar.gz
  unzip -l dist/diskette_*_windows_arm64.zip
  dist/diskette_linux_amd64_v1/diskette --version
  file dist/diskette_linux_amd64_v1/diskette
  git status --short
  ```

  Expect: six archives (four `.tar.gz`, two `.zip`) and `checksums.txt`; `OK` on six lines; the tar listing `LICENSE`, `README.md`, `THIRD-PARTY-NOTICES.txt`, `diskette`; the zip listing the same with `diskette.exe`; `diskette 0.0.0-SNAPSHOT-<sha>`; `ELF 64-bit LSB executable, x86-64, ... statically linked`; and `git status --short` showing no `THIRD-PARTY-NOTICES.txt`, `dist/` or `web/dist` entry.
- [x] **Step 4: Check the notices file in an archive**: extract it from the Linux archive and count its parts as in Task 2 Step 5 (24 `module` headings, 89 npm packages, the OFL line).

  ```
  tar -xzf dist/diskette_*_linux_amd64.tar.gz -C /tmp/claude-1000/s/558495406674/scratchpad/out THIRD-PARTY-NOTICES.txt
  ```

- [x] **Step 5: Remove the build output** the snapshot made, which is gitignored: `rm -rf dist/*` and `make build` to restore the unstamped binary. Nothing is committed in this task.

### Testing

- [x] **Unit** · `internal/cli/root_test.go`: `TestVersionFlagPrintsTheVersion` passes (`go test ./internal/cli -run TestVersionFlagPrintsTheVersion -v`), and `go test ./...` still passes.
- [x] **Feature** · N/A: the snapshot build below is the end-to-end check of this phase, and the workflow runs of Phase 2 check `release.yml`.
- [x] **Verification** · Done when items 1, 2 and 8, and the local half of items 3 and 4 (six archives, `sha256sum -c`, `file` on the Linux binary). Tick when Task 1 Step 5 and Task 6 Steps 2 to 4 hold on fresh runs. Evidence: snapshot release succeeded, six archives, `sha256sum -c` six OK, `file` reports statically linked, notices 24 modules and 89 npm packages and the OFL text, `go test ./...` passes.

##### Manual *(covers VP-7 locally, Done when items 1, 3, 4, 8)*

1. From the repository root run `make build`, then `./diskette --version`: expect `diskette dev`.
2. Run `VERSION=0.1.0 make release`, then `./diskette --version`: expect `diskette 0.1.0`. Run `make build` again.
3. Run the snapshot build of Task 6 Step 2: expect `release succeeded`.
4. Run `(cd dist && sha256sum -c checksums.txt)`: expect six `OK` lines.
5. Run `file dist/diskette_linux_amd64_v1/diskette`: expect `statically linked`.
6. Run the five smoke commands with the Linux binary in an empty folder, with a bare environment:

   ```
   dir=$(mktemp -d)
   cd "$dir"
   env -i HOME="$dir" PATH=/usr/bin:/bin /storage/development/lioneil/diskette/dist/diskette_linux_amd64_v1/diskette --version
   env -i HOME="$dir" PATH=/usr/bin:/bin /storage/development/lioneil/diskette/dist/diskette_linux_amd64_v1/diskette init --key ST --name Smoke
   env -i HOME="$dir" PATH=/usr/bin:/bin /storage/development/lioneil/diskette/dist/diskette_linux_amd64_v1/diskette new "First ticket"
   env -i HOME="$dir" PATH=/usr/bin:/bin /storage/development/lioneil/diskette/dist/diskette_linux_amd64_v1/diskette move ST-0001 todo
   env -i HOME="$dir" PATH=/usr/bin:/bin /storage/development/lioneil/diskette/dist/diskette_linux_amd64_v1/diskette list
   ```

   Expect `diskette 0.0.0-SNAPSHOT-<sha>`, `initialised ST in docs/dev`, a `ST-0001` line under `docs/dev/backlog/`, the same ticket under `docs/dev/todo/`, and a table row `ST-0001  3  todo  First ticket`, each exit code 0 (the same commands ran clean with the unstamped binary in the scratchpad).
7. Cleanup: `rm -rf "$dir" dist/*`.

## Phase 2: Test the workflow on GitHub

Everything here needs the repository on GitHub. Each tag step needs the user's go-ahead.

### Task 7: Push the branch and open the draft pull request

**Kind:** peripheral (repository operations)
**Breaking cases:** N/A: git and `gh` operations.

- [x] **Step 1: Push the branch:**

  ```
  git push -u origin chore/DEV-0190-publish-release-builds
  ```

- [x] **Step 2: Open a draft pull request** with the title `ci: publish release builds with the version` and a body built from `.github/pull_request_template.md`: read the template, write the body in its sections and order, delete the sections that do not apply, and tick **Checks** only for what ran in this branch. Use `gh pr create --draft --title ... --body-file FILE` with the body file written from the template (a free-form body is refused by the repository's rule). Avoid angle-bracket placeholders in the body.
- [x] **Step 3: Wait for the pull request's checks:**

  ```
  gh pr checks --watch
  ```

  Expect `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)` to pass. `release.yml` does not run on a pull request, since it triggers only on tags. A failure here is fixed in the branch (use the `debugging` skill) before any tag.

### Task 8: Test the whole chain with a release candidate tag

**Kind:** peripheral (a live run)
**Breaking cases:** the tag points at a commit on the branch, not on `main` (targets a workflow that only works for tags on `main`, which the squash merge would hide); the first run is the first time `ubuntu-24.04-arm`, `macos-15-intel` and `windows-11-arm` are asked for, so any label error shows here.

- [x] **Step 1: Needs the user.** Ask for the go-ahead to push the tag `v0.1.0-rc.1` on the branch head, once the checks of Task 7 pass. On their go-ahead:

  ```
  git tag v0.1.0-rc.1
  git push origin v0.1.0-rc.1
  ```

- [x] **Step 2: Watch the run:**

  ```
  gh run watch
  gh run list --workflow release.yml --limit 1
  ```

  Expect `build`, six `smoke (...)` jobs and `publish` all green. When a runner label is unknown, the job fails at queueing with a message naming the label: fix the label in `release.yml` on the branch, commit, and, with the user's go-ahead, delete the tag and push it again on the new head (Task 10 commands).
- [x] **Step 3: Read each smoke job's log** (`gh run view --log`): expect `diskette 0.1.0-rc.1` from each of the six, and no failed step.
- [x] **Step 4: Check the release page:**

  ```
  gh release view v0.1.0-rc.1 --json isPrerelease,assets --jq '{pre: .isPrerelease, assets: [.assets[].name]}'
  ```

  Expect `pre: true` and the seven names from the Global constraints list, with `0.1.0-rc.1` as the version.
- [x] **Step 5: Verify the downloaded files:**

  ```
  dir=$(mktemp -d)
  gh release download v0.1.0-rc.1 --dir "$dir"
  (cd "$dir" && sha256sum -c checksums.txt)
  tar -xzf "$dir"/diskette_0.1.0-rc.1_linux_amd64.tar.gz -C "$dir"
  "$dir"/diskette --version
  file "$dir"/diskette
  ```

  Expect six `OK` lines, `diskette 0.1.0-rc.1` and `statically linked`.

### Task 9: Show that a failing smoke job stops the release

**Kind:** peripheral (a live negative run)
**Breaking cases:** the smoke jobs fail while `build` passes (targets a `publish` job that runs anyway, as it would if it used `if: always()` or lost `needs: smoke`); the throwaway tag must not match an existing release (targets a leftover from Task 8).

- [x] **Step 1: Make a throwaway branch with the smoke broken on purpose:**

  ```
  git switch -c chore/smoke-fail-check
  ```

  In `.github/workflows/release.yml`, change the last line of the smoke script to `"$exe" list | grep -q 'ST-9999'` and commit it:

  ```
  git commit -am "ci: break the smoke test on purpose"
  ```

- [x] **Step 2: Needs the user.** Ask for the go-ahead to push the throwaway branch and the tag `v0.0.0-smoke-fail.1`. On their go-ahead:

  ```
  git push -u origin chore/smoke-fail-check
  git tag v0.0.0-smoke-fail.1
  git push origin v0.0.0-smoke-fail.1
  ```

- [x] **Step 3: Watch the run** with `gh run watch`: expect `build` green, the six smoke jobs red, and `publish` skipped. Then check that no release was made:

  ```
  gh release view v0.0.0-smoke-fail.1
  ```

  Expect `release not found`.
- [x] **Step 4: Needs the user.** Ask for the go-ahead to delete the throwaway tag and branch, and on it:

  ```
  git push origin :refs/tags/v0.0.0-smoke-fail.1
  git tag -d v0.0.0-smoke-fail.1
  git switch chore/DEV-0190-publish-release-builds
  git push origin --delete chore/smoke-fail-check
  git branch -D chore/smoke-fail-check
  ```

### Task 10: Delete the release candidate and finish

**Kind:** peripheral (cleanup)
**Breaking cases:** N/A: deletions.

- [x] **Step 1: Needs the user.** The squash merge replaces the tagged commit, so the rc release and tag are deleted after the checks of Tasks 8 and 9. Ask for the go-ahead, and on it:

  ```
  gh release delete v0.1.0-rc.1 --cleanup-tag --yes
  git tag -d v0.1.0-rc.1
  ```

  `--cleanup-tag` removes the remote tag too. Check with `gh release list` (no entries) and `git ls-remote --tags origin` (no `v0.1.0-rc.1` and no `v0.0.0-smoke-fail.1`).
- [x] **Step 2: Compare the branch with the ticket's bar.** Read each Done when item against the evidence of Tasks 1, 6, 8 and 9, and report anything missing before the pull request leaves draft.

### Testing

- [x] **Unit** · N/A: Phase 1 holds the unit test; this phase adds no code.
- [x] **Feature** · N/A: the workflow runs of Tasks 8 and 9 are the feature check.
- [x] **Verification** · Done when items 3 to 7. Tick when the rc run is green with the seven assets and `pre: true`, the six smoke jobs printed `diskette 0.1.0-rc.1`, the failing-smoke run left no release, and the tags are deleted.
  - Items 3 to 7: pass (rc.2 run 49455817508 and the smoke-fail run 49452547979; evidence in the Result note above).

##### Manual *(covers VP-7, Done when items 3 to 7)*

1. Task 8 Step 1: with the user's go-ahead, push `v0.1.0-rc.1` on the branch head.
2. Run `gh run list --workflow release.yml --limit 1`: expect status `completed` and conclusion `success`.
3. Run `gh run view --json jobs --jq '.jobs[] | [.name, .conclusion] | @tsv'` on that run: expect `build`, six `smoke (...)` and `publish` all `success`.
4. Run the commands of Task 8 Steps 4 and 5: expect seven assets, `pre: true`, six `OK` lines and a static binary.
5. Task 9: expect the smoke run red, `publish` skipped and `release not found`.
6. Cleanup: the deletions of Task 9 Step 4 and Task 10 Step 1.

Result, 2026-12-15:
- Task 7: draft pull request #142; the four checks passed on 492e56b9 and again on 1604f6eb after the review fixes.
- Task 8: `v0.1.0-rc.1` on 492e56b9 (run 49453988362) passed `build`, six `smoke` jobs and `publish`, with `pre: true` and seven assets; the downloads passed `sha256sum -c`, printed `diskette 0.1.0-rc.1` and are static. After the review fixes the chain ran again as `v0.1.0-rc.2` on 1604f6eb (run 49455817508), all green, the release immutable with seven assets, and the notices hold the musl, mmap-go, Lucide, inlined npm and OFL texts. The tag moved to rc.2 because the repository has immutable releases turned on: once `v0.1.0-rc.1` was published and deleted, GitHub refused to create the tag again (`GH013`, creations being restricted). `docs/wiki/work/releases.md` says so.
- Task 9: `v0.0.0-smoke-fail.1` (run 49452547979) passed `build`; all six smoke jobs ran `--version`, `init`, `new` and `move`, then failed at the deliberate check; `publish` was skipped and no release exists. The throwaway tag and branch were deleted.
- Task 10: both rc releases and their tags were deleted on the user's go-ahead; no release or tag remains.

## User Testing Guide

*Unrehearsed: the user approved the tag runs and asked to merge once they passed, 2026-12-15; the agent ran Setup, the Walkthrough and the Cleanup as Tasks 7 to 10.*
*Needs you: nothing; the first real release is the `v0.1.0` tag on `main` at the end of the sprint.*

### Setup

1. The branch `chore/DEV-0190-publish-release-builds` is pushed, the draft pull request is open and its four checks pass (Task 7). Re-check with `gh pr checks`.
2. Needs you: say go for the tag `v0.1.0-rc.1` on the branch head. The agent runs `git tag v0.1.0-rc.1` and `git push origin v0.1.0-rc.1`.

### Walkthrough *(covers VP-7)*

1. Open the Actions tab and the `release` run for `v0.1.0-rc.1`: expect `build`, six `smoke (...)` jobs (`linux_amd64`, `linux_arm64`, `darwin_amd64`, `darwin_arm64`, `windows_amd64`, `windows_arm64`) and `publish`, all green.
2. Open the `smoke (windows_arm64)` job and its `Smoke test` step: expect `diskette 0.1.0-rc.1` and no error.
3. Open https://github.com/lioneil/diskette/releases/tag/v0.1.0-rc.1: expect a `Pre-release` label and these assets: the six archives named `diskette_0.1.0-rc.1_<os>_<arch>` and `checksums.txt`.
4. Download `diskette_0.1.0-rc.1_linux_amd64.tar.gz` and `checksums.txt` into one folder and run `sha256sum -c --ignore-missing checksums.txt`: expect `OK` for the archive.
5. Unpack it, run `./diskette --version`: expect `diskette 0.1.0-rc.1`. Open `THIRD-PARTY-NOTICES.txt` beside it: expect the Go standard library, the Go modules, the npm packages and the SIL Open Font License of EB Garamond.
6. Open the README on the branch: expect a `release` badge after the `MCP` badge, and the page `docs/wiki/work/releases.md` reading as a procedure you could follow.
7. Failing smoke (shown once): the run of `v0.0.0-smoke-fail.1` shows red smoke jobs and a skipped `publish`, and the releases page has no `v0.0.0-smoke-fail.1`.
8. A tag with no hyphen cannot be shown before the merge, since `v0.1.0` is the first real release and is cut from `main` after the merge by the steps in the wiki page. That step is the one the user performs when ready.

### Cleanup

1. Needs you: say go for the deletions. The agent runs `gh release delete v0.1.0-rc.1 --cleanup-tag --yes` and the deletions of Task 9 Step 4, then `git ls-remote --tags origin` shows no tag.
2. `rm -rf dist/*` in the working copy.
