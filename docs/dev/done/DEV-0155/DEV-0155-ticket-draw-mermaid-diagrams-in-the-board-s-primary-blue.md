---
title: Draw Mermaid diagrams in the board's primary blue
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0004
created: 2026-11-12T15:54:45+08:00
updated: 2026-11-12T18:14:04+08:00
resolved: 2026-11-12T18:14:04+08:00
rank: 149504
---

Draw the Mermaid diagrams in a ticket's text in the board's primary blue, in both themes, and redraw them when the theme changes. Requested by the user on 2026-11-12; design approved the same day.

### Need / Pain / Gain

`renderDiagrams` in `web/src/composables/useMarkdown.js` sets Mermaid's stock `default` or `dark` theme, so diagrams come out in Mermaid's purple and grey and look pasted in from another product. The board's blue is `--primary` in `web/src/styles/imago-tokens.css` (`#1848cc` light, `#6690f5` dark), with `--primary-soft` (`#e8eeff` light, `#1b2b47` dark) as its pale fill.

Diagrams also keep the colours they were drawn with: `useMarkdown` repaints only on mount and when the text changes (`onMounted(paint)` and `watch(() => [props.source, props.path, props.root], paint)`), so after a theme switch an open ticket shows the other theme's colours until it is reopened.

### Business Value

Diagrams read as part of the board in both themes, and a theme switch never leaves an open ticket with clashing colours.

### User Story

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone reading a ticket with a diagram, I want its nodes, lines and slices in the board's blue, so that diagrams look like part of the board. | Mermaid's stock purple and grey | this ticket |
| US-2 | As someone reading in the dark theme, I want the dark theme's blues, with labels I can read. | Mermaid's stock `dark` theme | this ticket |
| US-3 | As someone who switches theme with a ticket open, I want its diagrams to redraw in the new theme within about 300 ms. | They keep the old colours until the ticket reopens | this ticket |
| US-4 | As a writer who sets a diagram's own theme with a `%%{init: ...}%%` line, I want my choice kept. | Mermaid applies it | exists: Mermaid's directive handling |

### Acceptance Criteria

1. [ ] Diagrams draw with Mermaid's `base` theme and theme variables read from the page's CSS tokens at draw time: node fill `--primary-soft`, node borders, arrows and lines `--primary`, labels in the board's text colour, background the board's surface colour; in the dark theme Mermaid's `darkMode` is on and the dark tokens are used.
2. [ ] Pie slices, timeline and kanban sections, xy chart series, gantt tasks and the other per-series colours use a six-colour cool palette, primary blue first, repeated from the seventh series, with a set for each theme (the spec's Design lists them). Pie slices are opaque. Changed from shades of blue on 2026-11-12, after the mockup showed neighbouring shades too alike.
3. [ ] Label text on the node fill has a contrast ratio of at least 4.5:1 in both themes.
4. [ ] When the theme changes, by the Settings theme switch (`data-theme` on the root element) or by the system's `prefers-color-scheme` while the board follows the system, an open ticket's diagrams redraw in the new theme within about 300 ms, with no reload.
5. [ ] A diagram that sets its own theme with a `%%{init: ...}%%` line keeps it.
6. [ ] Every diagram type that renders before the change still renders after it, in both themes.
7. [ ] Vitest covers the helper that maps token values to Mermaid's theme variables (non-round token values, shortened hex such as `#fff`, both themes, the palette's repeat, label contrast) and the redraw on a theme change, by Settings and by the system theme.

### Feature checklist

#### Settings entry
N/A

#### Keyboard shortcut
N/A

#### Context menu entry
N/A

#### Keyboard navigation
Unchanged

#### Accessibility
Labels on the node fill, on every series colour and on sequence numbers reach at least 4.5:1 contrast in both themes (criterion 3). The six series colours differ in hue and lightness so neighbouring slices stay apart; the browser check covers a pie chart with seven slices. Redrawing on a theme change moves no focus and announces nothing.

#### Components and styling
No new components or classes. The colours come from the existing `--primary`, `--primary-soft`, text and surface tokens. A mockup showing a flowchart, a sequence diagram, a pie chart and a gantt chart in both themes is approved by the user before the change is built.

#### Responsive layout
Unchanged

#### Read-only board
Unchanged: diagrams draw the same for a viewer without write access.

#### Empty, loading and error states
Unchanged: a diagram that does not parse stays as its source, and one whose engine the build leaves out shows the existing "not available" note.

#### Live updates
A theme change redraws the open ticket's diagrams (criterion 4). A change to the ticket's text from the CLI, an agent or another browser redraws as it does today.

#### CLI, MCP and API parity
N/A: diagram colours exist only in the browser's rendering.

#### Bulk operations
N/A: rendering applies to one open ticket.

#### Documentation
N/A

### Out of Scope

- Diagram fonts and sizes.
- Diagram types the build leaves out (ELK layouts, mindmap and architecture, math in labels): they stay unavailable.
- Diagrams in the CLI or exported files.

### Additional Information

- Design: approved in chat on 2026-11-12 (soft fill with blue lines; a six-colour cool series palette, chosen over shades of blue; redraw on theme switch). The mockup, approved on 2026-11-12, is in this ticket's `progress/mockup/` folder (gitignored).
- Related: DEV-0038 (the web build's chunks; its scratch project with one diagram per type is reused for the browser check).
- Open questions: none.
