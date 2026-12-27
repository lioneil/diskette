---
title: Upgrade Mermaid to version 13
type: task
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-12-27T14:01:27+08:00
updated: 2026-12-27T14:01:27+08:00
---

### Summary

Move the board from Mermaid 12.3.0 to Mermaid 13, and keep every diagram type that renders today.

### Impact

- Mermaid draws the diagrams in tickets and wiki pages. Its release notes call version 13 a ground-up rewrite with a package for each diagram type.
- Until the upgrade, the board stays on version 12.
- The tests replace Mermaid with a mock (`vi.mock('mermaid')` in `web/tests/useMarkdown.test.js`), so the green checks of the Dependabot pull request do not show that a diagram renders.

### Approach

- Read the migration guide of version 13 first.
- `web/vite.config.js` leaves out the heavy optional engines by package name (`leftOut`: ELK, Cytoscape with its two layouts, and KaTeX) and resolves them to `web/stubs/mermaid-unavailable.js`. Check which packages version 13 loads for them, and whether `mermaid`, `mermaid/slim` or `@mermaid-js/mermaid-base` with chosen diagram packages fits better.
- `chunkSizeWarningLimit` in the same file is set for the parser module of version 12. Set it again for the new chunks.
- `renderDiagrams` in `web/src/composables/useMarkdown.js` calls `parse`, `initialize` and `render`, and sets the layout to dagre. `web/src/composables/useDiagramTheme.js` maps the board's colors onto `themeVariables`. Check each against version 13.
- Before the change, render one diagram of each type in Light, Dark, Retro Light and Retro Dark with version 12, and keep the pictures to compare.

### Done when

- [ ] Every diagram type that renders on version 12 renders on version 13, in all four themes, in a ticket and on a wiki page.
- [ ] A diagram type the board leaves out shows its source, as it does today.
- [ ] A diagram that sets its own theme keeps it.
- [ ] The initial JavaScript is under its 150 KB budget, and the size of the binary before and after is recorded here.
- [ ] A diagram renders with no network connection.

### Additional information

- Source: Dependabot pull request #197, closed on 2026-12-27 in favor of this ticket.
- Related: DEV-0262, for how Dependabot treats a major update.
