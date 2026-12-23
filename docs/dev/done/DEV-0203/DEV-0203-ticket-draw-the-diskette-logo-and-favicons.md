---
title: Draw the Diskette logo and favicons
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0069
created: 2026-11-26T19:44:39+08:00
updated: 2026-12-11T13:01:05+08:00
sprint: SPRINT-0008
rank: 20593
links: {relates: [DEV-0204]}
resolved: 2026-12-11T13:01:05+08:00
---

### Goal

**As someone who opens the board or the repository**, _I want Diskette to have its own mark in the browser tab, the app bar and the README_, **so that** _I can find its tab among the others and recognise the project at a glance_.

### Need / Pain / Gain

Diskette has no logo. `web/index.html` sets only the `<title>` and links no icon, so the tab shows the browser's blank page icon. `web/public/` holds only fonts. The app bar's `Brand.vue` shows the project's name in the serif face beside `TicketKeyBadge`, with nothing that says Diskette. The server already serves any file at the root of the web build, revalidated on each load (`asset` in `internal/httpserver/assets.go`, with `/favicon.svg` in `assets_test.go`), so the icons need files and links only. The user wants the branding in place before the repository goes public (DEV-0189).

### Business Value

The project gets a recognisable identity for the public launch: the tab, the app bar, the README header and the release page all show the same mark, and DEV-0069's About page and the tray icons build on it.

### Acceptance Criteria

1. [x] The mark arrives approved as SVG from outside the repository, the mark alone and the mark with the word Diskette. The dark versions are made from it in this ticket by recoloring the outline, and the user approves the set in the ticket's mockup.
2. [x] The four SVG files, the mark and the wordmark each in a light and a dark version, are in `docs/assets/branding/`, where the README and DEV-0069's About page read them, with the user's original files unchanged in its `source/` folder.
3. [x] The tab icon is `/favicon.svg`, whose colors follow `prefers-color-scheme` inside the file so it reads on light and dark tab strips, with `/favicon.ico` (16, 32 and 48 px) for browsers without SVG icons and `/apple-touch-icon.png` (180 px). The three files are in `web/public/`, and `web/index.html` links all three.
4. [x] The app bar's brand shows the mark before the project name, at the height of the name's text, in the theme's colors. The brand link's accessible name is unchanged, and the mark is decorative (`aria-hidden="true"`).
5. [x] Every mark's outline keeps a contrast of at least 3:1 against the app bar and the README's background in both themes, and every letter of the wordmark has an edge in the outline color, so each of its color bands reads against the edge.

### Feature checklist

#### Settings entry

N/A: the mark follows the theme and has nothing to set.

#### Keyboard shortcut

N/A: nothing new to run.

#### Context menu entry

N/A: no new action.

#### Keyboard navigation

Unchanged: the brand stays one link and one Tab stop.

#### Accessibility

The mark in the app bar is decorative, so the brand link keeps its name, the project's name and ticket key. The SVG favicon switches colors with `prefers-color-scheme`. The marks meet 3:1 against their backgrounds in both themes. Nothing moves, so reduced motion needs nothing.

#### Components and styling

New: `IllustrationDiskette.vue` in `components/illustrations/`, the approved mark as a template-only illustration whose colors come from tokens, sized and inked by `Brand.vue`. Reused: `Brand.vue`, `Flex`, `TicketKeyBadge`. The user sees the app bar with the mark in both themes before it is committed.

#### Responsive layout

At 1440 px the app bar shows the mark and the project name. At 390 px `Brand.vue` is hidden today, and stays hidden unless the approved mockup shows the mark alone there. The tab icon is the same at every width.

#### Read-only board

Unchanged: a viewer without write access sees the same mark.

#### Empty, loading and error states

The tab icon shows from the first paint. `Brand.vue` renders nothing until the project's details load, as today, and then shows the mark with the name.

#### Live updates

N/A: the mark is static.

#### CLI, MCP and API parity

N/A: the mark is a browser and README asset. The server serves the icon files from the web build with no new route.

#### Bulk operations

N/A: no action on tickets.

#### Documentation

DEV-0084's README rewrite shows the wordmark at its top, light or dark with GitHub's theme. The About page of DEV-0069 credits the mark's author.

### Out of Scope

- The system tray icons, drawn from the approved mark in DEV-0204.
- The About page, help center entries and wiki pages, the rest of DEV-0069.
- A web app manifest and install icons.
- Color in the CLI's output (DEV-0091).

### Additional information

- Source: the user's list on 2026-11-26 of what must ship before going public: bulk operations, Diskette branding (logos, favicons, system tray icons) and the Settings revamp.
- Design: the mark is designed and approved outside the repository. The dark versions, the line weight at small sizes, the favicon.ico drawing and the letter edge were chosen in the mockup in this ticket's `mockup/` folder on 2026-12-11; the user checks the app bar with the mark in both themes before the commit.
- Related: DEV-0069 (epic), DEV-0084 (README), DEV-0189 (going public).
- Open questions: none.
