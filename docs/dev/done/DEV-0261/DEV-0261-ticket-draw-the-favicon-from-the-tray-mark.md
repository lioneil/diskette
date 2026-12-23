---
title: Draw the favicon from the tray mark
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
sprint: SPRINT-0010
created: 2026-12-22T01:13:13+08:00
updated: 2026-12-22T01:28:19+08:00
resolved: 2026-12-22T01:28:19+08:00
rank: 241664
---

### Goal

**As someone with the board open in a browser tab and the tray in the panel**, _I want the tab's favicon to be the same icon the system tray shows_, **so that** _Diskette looks like one app in the tab strip and in the panel_.

### Need / Pain / Gain

DEV-0259 made the Linux tray icon the hand-drawn mark: a cream fill, an ink outline and a white label, drawn for each size in `assets/tray/source/mark-16.svg` to `mark-48.svg` and rendered to `assets/tray/tray-16.png` to `tray-48.png`. The favicon still uses the older pixel floppy: `web/public/favicon.svg` is the 16 px pixel master `assets/tray/source/tray-16.svg` in ink, cream under a dark color scheme, and `web/public/favicon.ico` holds the 16, 32 and 48 px pixel masters in ink. The tab and the panel now show two different icons. The user asked on 2026-12-22 for the favicon to use the tray icon.

### Business Value

One icon for the app in the panel and in the browser, so the board's tab is easy to find among other tabs.

### Acceptance Criteria

1. [x] **When** the board is open in a browser, **then** the tab shows the Linux tray icon: the hand-drawn mark with a cream fill, an ink outline and a white label.
2. [x] **Then** `web/public/favicon.ico` holds three frames, 16, 32 and 48 px, whose pixels are those of `assets/tray/tray-16.png`, `tray-32.png` and `tray-48.png`.
3. [x] **Then** `web/index.html` links the ICO as the only icon of the tab, and `web/public/favicon.svg` is removed, so no browser picks the old pixel floppy.
4. [x] **Then** the tab shows the same icon in a light and a dark browser theme.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A: a favicon is not focusable.

#### Accessibility

The cream fill keeps the icon visible on a dark tab strip and the ink outline on a light one, as DEV-0259 settled for a dark and a light panel. So the dark-scheme variant of `favicon.svg` is no longer needed.

#### Components and styling

No component or class changes. The ICO is packed from the three tray PNGs that are already in the repository, so the tab draws the drawing made for each size. An SVG favicon would draw one master at every size, and the cream fill of the tray icons is a raster flood fill made by `assets/tray/source/render.html`, so no SVG draws the same pixels. Mockup: N/A, the user named the icon, and DEV-0259's mockup approved its drawing.

#### Responsive layout

N/A

#### Read-only board

The same for a viewer without write access.

#### Empty, loading and error states

N/A

#### Live updates

N/A: a running board serves the favicon from its binary, so a board started before the install shows the old icon until it restarts.

#### CLI, MCP and API parity

N/A: browser only.

#### Bulk operations

N/A

#### Documentation

`docs/wiki/brand.md`: the `web/public/` list, the `favicon.svg` and `favicon.ico` entries and the favicon render steps say the ICO is packed from the tray PNGs.

### Out of Scope

- `apple-touch-icon.png`, which is already the hand-drawn mark with its seven bands at 180 px.
- The Windows tray icons and the macOS templates.
- A release: the favicon ships with v0.2.0 (DEV-0250).

### Additional information

- Source: the user's request in the session of 2026-12-22.
- Design: N/A, the icon is the tray icon from DEV-0259.
- Related: DEV-0203 (the first favicon), DEV-0259 (the tray mark), DEV-0250 (Release v0.2.0).
- Open questions: none.
