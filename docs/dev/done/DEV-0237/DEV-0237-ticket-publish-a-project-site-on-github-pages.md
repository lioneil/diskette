---
title: Publish a project site on GitHub Pages
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 5
parent: DEV-0173
created: 2026-12-15T09:44:30+08:00
updated: 2026-12-23T15:00:13+08:00
links: {relates: [DEV-0235, DEV-0236, DEV-0191]}
sprint: SPRINT-0010
rank: 229376
resolved: 2026-12-23T15:00:13+08:00
---

### Summary

Publish a one-page project site at https://lioneil.github.io/diskette/, the address for the repository's website field and for posts about Diskette. It says what Diskette is, shows the board in its three themes, gives the install command, and links to the wiki, the releases and the repository. GitHub Pages is not set up for the repository yet.

### Impact

- A visitor who arrives from a post or a search sees the product before the code.
- The repository's About panel links to the site.
- A shared link to the site shows the social preview image.

### Approach

- Source in `site/` at the repository root: `index.html` with one stylesheet and no build step, using the brand colors and EB Garamond from `docs/wiki/brand.md` and `web/public/fonts/`, the wordmark from `docs/assets/branding/`, and the screenshots from `docs/assets/img/screenshots/`. The workflow copies those shared files into the published folder, so each file has one copy in the repository.
- Sections, in order: the wordmark and the README's first sentence; the three theme screenshots; who it is for, single developers and teams, as the README puts it; install, with the one-line script once it ships and the source build until then; links to the wiki, the releases and the repository; the license line.
- The page follows the visitor's light or dark preference with `prefers-color-scheme`, meets WCAG AA contrast in both, respects reduced motion, and has no sideways scroll at 390 px.
- Meta tags: the title, the description, `og:image` and `twitter:card` set to `summary_large_image`, with the social preview PNG as the image, and the favicon from `web/public/`.
- Before the build, show the user a static mockup at 1440 px and 390 px in both color schemes, and build what they approve.
- `.github/workflows/pages.yml` runs on a push to `main` that changes `site/` or the files it copies, and on `workflow_dispatch`, with `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages`, and the `pages: write` and `id-token: write` permissions they need.
- Needs the user's go-ahead: turn on Pages with GitHub Actions as its source, and set the repository's website field to the site:

  ```
  gh api -X POST repos/lioneil/diskette/pages -f build_type=workflow
  gh repo edit lioneil/diskette --homepage https://lioneil.github.io/diskette/
  ```

### Done when

- [x] https://lioneil.github.io/diskette/ serves the approved page, deployed by `pages.yml` from `main`.
- [x] The page works at 1440 px and 390 px with no sideways scroll, in light and dark, with AA contrast in both.
- [ ] Its `og:image` is the social preview image, and a pasted link shows it.
- [x] The repository's website field links to the site.

### Amendments

- 2026-12-23: the user reviews the actual page in place of a mockup.
- 2026-12-23: the page shows the four themes, puts the install command first, and adds one example ticket whose lane and file path change together. The documentation link goes to the README until the wiki has pages (DEV-0236).
- 2026-12-23: the wordmark files lose the outline around the letters, as in the original art, and the page's heading is in italic.
- 2026-12-23: the four Board pictures are taken again with `capture-board.mjs` in this folder, with no Coming Soon label and with Reports, Wiki and Chat as ordinary sidebar links.
- 2026-12-23: the user approved the page. The review's fixes added a line about the PATH under Your first ticket, and `--as claude` to the MCP command. GitHub Pages is on, with GitHub Actions as its source. The live address, the pasted link and the website field are checked after the merge, and the ticket closes then.
- 2026-12-23: the page is live, and the website field links to it. The live page has the preview tags, and its preview image loads. No link has been pasted into a chat app or a social site yet, so that line stays open.

### Out of Scope

- A live demo of the board.
- A custom domain.
- Documentation pages, which are on the wiki.
