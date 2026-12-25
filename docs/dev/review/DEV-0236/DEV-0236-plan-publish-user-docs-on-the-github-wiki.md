# Publish user docs on the GitHub wiki

**Goal:** the user documentation is written once, in `docs/wiki/guide/`, and its marked pages are published on the repository's GitHub wiki.

**Architecture:** a small Go program builds the published copy of the pages with `publish: true` in a folder. A workflow on `main` commits that folder to the wiki repository. A second program writes `commands.md` from the commands' help text, and CI fails when the file is out of date.

**Tech stack:** Go standard library, `internal/mdlink`, `internal/store`, `internal/cli`, GitHub Actions.

## Global constraints

- `docs/wiki/coding/` is an installed copy and is never edited.
- A page with no `publish: true` is never in the published copy.
- Each fact on a page is checked against the code or a run of the binary built from this branch. Each command shown runs as written in a scratch project outside the repository.
- Pages follow the README's register: semi-formal, plain, short declarative sentences, no em or en dashes, no hard wrapping. Each page starts with its front matter, then `# Title`, then a one or two sentence summary.
- No ticket codes or process words in pages, source, tests or commit subjects.
- No test beyond the one in Task 1.

## Code grounding

- Create: `scripts/wikipublish/main.go`: builds the published copy of the wiki in a folder.
  - Reuse: `mdlink.Find`, `mdlink.IsRelative` and `mdlink.Split` in `internal/mdlink/mdlink.go` read the links; `store.Parse` and `Doc.Get` in `internal/store/doc.go` read the front matter. `mdlink.Rewrite` writes relative paths only, so it cannot write the wiki's addresses.
  - Tests: core, because an unmarked page that is published leaks an internal note. One test file.
  - Layers: none of the server, API, CLI, MCP or board changes. The board already hides front matter (`stripFrontmatter` in `web/src/composables/useMarkdown.js`), and `mdlink.Title` skips it.
- Create: `scripts/commandpage/main.go`: writes `docs/wiki/guide/commands.md` from the help text.
  - Reuse: `cli.Execute` in `internal/cli/root.go`, called in process with `--help`, so the page always has the text the binary prints.
  - Tests: none. The CI step that compares its output with the committed page covers it.
- Create: `.github/workflows/wiki.yml`: mirrors `.github/workflows/pages.yml` for its trigger, concurrency and `main` guard.
- Modify: `.github/workflows/ci.yml`, job `test`: a step after Build, on Linux only, that writes the commands page and fails on a difference.
- Create: `docs/wiki/home.md`, `docs/wiki/sidebar.md`, `docs/wiki/footer.md`: the board's home (`resolve` in `useWikiPages.js` prefers `home` to `README`), the rail above the tree (`useWikiRail.js`) and the footer under every page (`useWikiFooter.js`).
- Create: the ten pages of `docs/wiki/guide/`.
- Modify: `docs/wiki/README.md`: how a page is published.
- Modify: `README.md`: the wiki in the nav, links from its sections, and the missing `wiki` row in the Commands table.
- Modify: `site/index.html:44` and `site/index.html:257`: the two documentation links.

## Pages

| File | Title | Published as |
|---|---|---|
| `home.md` | Diskette | `Home.md` |
| `guide/installation.md` | Installation | `Installation.md` |
| `guide/getting-started.md` | Getting started | `Getting-started.md` |
| `guide/boards-and-tray.md` | Boards and the system tray | `Boards-and-the-system-tray.md` |
| `guide/ticket-files.md` | Ticket files | `Ticket-files.md` |
| `guide/sprints.md` | Sprints | `Sprints.md` |
| `guide/teams.md` | Teams | `Teams.md` |
| `guide/ai-agents-and-mcp.md` | AI agents and MCP | `AI-agents-and-MCP.md` |
| `guide/configuration.md` | Configuration | `Configuration.md` |
| `guide/commands.md` | Commands | `Commands.md` |
| `guide/troubleshooting.md` | Troubleshooting | `Troubleshooting.md` |

`sidebar.md` lists them in this order. The published address of a page is `https://github.com/lioneil/diskette/wiki/` followed by its published name without `.md`.

## Phase 1: Programs, workflow and pages

Tasks 1, 2 and 3 change different files and run at the same time. No subagent commits; the controller commits each task.

### Task 1: The two programs, the workflow and the links

**Kind:** core (which pages leave the repository)
**Breaking cases:** a page whose front matter has `publish: false`, and one with no front matter, are absent from the copy (targets an opt-out default); a link inside a code fence is unchanged while the same link in the text is rewritten (targets a plain text replace)

**Files:**

- Create: `scripts/wikipublish/main.go`, `scripts/wikipublish/main_test.go`, `scripts/commandpage/main.go`, `.github/workflows/wiki.yml`, `docs/wiki/guide/commands.md` (generated)
- Modify: `.github/workflows/ci.yml`, `README.md`, `site/index.html`, `docs/wiki/README.md`

**Interfaces:**

- Produces: `go run ./scripts/wikipublish OUT`, run from the repository root, which writes the copy to the folder `OUT` and prints each file it writes. `OUT` must be missing or empty, so nothing is overwritten.
- Produces: `go run ./scripts/commandpage`, run from the repository root, which writes `docs/wiki/guide/commands.md`.
- Produces: `func build(root, out string) ([]string, error)` in `scripts/wikipublish`.

Rules of `build`:

- A page is a `.md` file under `docs/wiki/`, outside dotted folders, whose front matter has `publish: true`.
- `home.md`, `sidebar.md` and `footer.md` at the top of the wiki become `Home.md`, `_Sidebar.md` and `_Footer.md`. Any other page is named after its first heading, with each space as a hyphen. A title may hold letters, digits, spaces and hyphens only.
- The front matter and the first heading are left out. A page other than the sidebar and the footer must start with `# Title`.
- A relative link is resolved against the page's folder, percent escapes decoded:
  - to a published page: `https://github.com/lioneil/diskette/wiki/NAME`, and `/wiki` alone for the home page;
  - to another file: `https://github.com/lioneil/diskette/blob/main/PATH`, or `/tree/main/PATH` for a folder;
  - of an image: `https://raw.githubusercontent.com/lioneil/diskette/main/PATH`.
  - The `#anchor` is kept. Links with a scheme, a leading `/` or only an anchor are unchanged.
- It is an error, naming the page, when two pages have the same name ignoring case, a page has no title, a title has another character, or a link's file is missing or outside the repository. Nothing is written when there is an error.

The commands page has the front matter `publish: true`, the title, one sentence on what the page is and that it is generated, the global flags once, then one `##` section for each command in the order `diskette --help` lists them and one `###` for each subcommand. Each section holds the command's help text in a fenced block without its Global Flags section. Hidden commands do not appear, because the names come from Available Commands. The output has no color and no version-dependent text.

The workflow runs on a push to `main` that changes `docs/wiki/**`, `scripts/wikipublish/**` or the workflow, and by hand. It builds the copy, clones the wiki with `GITHUB_TOKEN`, replaces the files, and commits and pushes only when something changed. When the clone fails it prints that the wiki needs a first page saved in the browser. The token never appears in a command's output.

- [x] **Step 1: Write `build` and its test.** One test, `TestBuild`, over a small project in `t.TempDir()`: it asserts the exact list of files written, and the text of one page with a link to a published page with an anchor, to an unpublished page, to a source file, an image, and a link in a fence.
- [x] **Step 2: Show the test can fail.** Make the filter accept every page, run `go test ./scripts/wikipublish`, record the assertion that fails, and restore the filter.
- [x] **Step 3: Write the commands page program,** run it, and run it again to show the file does not change.
- [x] **Step 4: Write the workflow and the CI step.**
- [x] **Step 5: Update the links** in `README.md`, `site/index.html` and `docs/wiki/README.md`.

### Task 2: Home, sidebar, footer and the first pages

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: documentation; the rehearsal runs every command shown

**Files:** Create: `docs/wiki/home.md`, `docs/wiki/sidebar.md`, `docs/wiki/footer.md`, and in `docs/wiki/guide/`: `installation.md`, `getting-started.md`, `boards-and-tray.md`, `troubleshooting.md`

- [x] **Step 1: Write the pages,** each fact from the code or a run.
- [x] **Step 2: Run every command shown** in a scratch project and correct the page to what it prints.

### Task 3: The reference pages

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: documentation; the rehearsal runs every command shown

**Files:** Create in `docs/wiki/guide/`: `ticket-files.md`, `configuration.md`, `sprints.md`, `teams.md`, `ai-agents-and-mcp.md`

- [x] **Step 1: Write the pages,** each key, default and tool argument from the code.
- [x] **Step 2: Run every command shown** in a scratch project and correct the page to what it prints.

### Testing

- [x] **Unit** · `scripts/wikipublish/main_test.go`: `TestBuild`.
- [x] **Feature** · N/A: the built copy is checked by hand below.
- [x] **Verification** · Done when: the pages and their commands, only marked pages with working links, and the CI check of `commands.md`.

##### Manual

1. Run `go run ./scripts/wikipublish` with a new folder in the scratchpad.
2. Expect `_Footer.md`, `_Sidebar.md`, `Home.md` and the ten pages of the table, and nothing else.
3. Expect every `blob/main` link to name a file git tracks, and every wiki link to name a file in the copy.
4. Change one line of `docs/wiki/guide/commands.md`, run `go run ./scripts/commandpage`, and expect `git diff` to show no change from the committed page.

## User Testing Guide

*Rehearsed 2026-12-25: every command in the guide pages driven once, 3 passages corrected. The walkthrough after the merge cannot be rehearsed.*

*Needs you: Setup 2 and 3, and the Walkthrough after the merge, because the workflow runs only on `main`.*

### Setup

1. The board of this repository runs on the branch's build.
2. Open https://github.com/lioneil/diskette/wiki, choose Create the first page and save it as it is. The first run replaces it.
3. Open https://github.com/lioneil/diskette/settings, and under Features tick Restrict editing to collaborators only.

### Walkthrough

1. Before the merge, open the Wiki page of the board and expect the new home page, with the page list above the tree.
2. Open each page of `guide` from that list.
3. After the merge, open https://github.com/lioneil/diskette/actions and expect the `wiki` run to be green.
4. Open https://github.com/lioneil/diskette/wiki and expect the home page, the sidebar and the footer.
5. Open Ticket files from the sidebar and follow one of its links.

### Cleanup

1. Nothing to undo.
