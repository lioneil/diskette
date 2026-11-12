---
title: Split the web build's chunks that trip Vite's 500 kB warning
type: task
priority: Low
reporter: lioneil
labels: [web]
created: 2026-10-30T23:48:43+08:00
updated: 2026-11-12T18:14:03+08:00
rank: 53248
sprint: SPRINT-0004
points: 2
resolved: 2026-11-12T18:14:03+08:00
---

`npm --prefix web run build` prints Vite's warning that some chunks are larger than 500 kB after minification. The board's first load is 74 KB gzipped against the 150 KB budget; two lazily loaded chunks cause the warning, and a warning that always prints hides a real regression in the initial bundle.

- `chunk-<hash>.js`, 629 kB (127 kB gzipped): Mermaid's Langium and Chevrotain parser, shared by 14 diagram types (architecture, cynefin, eventmodeling, gitGraph, info, packet, pie, radar, railroad, treemap, treeView, wardley and the Mermaid core). It loads when a ticket renders one of those diagrams.
- `useEditorKit-<hash>.js`, 491 kB (154 kB gzipped): TipTap, loaded when the body editor opens. It is 9 kB under the limit, so the next editor extension trips the warning too.

Options to weigh: split the parser chunk with `build.rolldownOptions.output.codeSplitting`; stub the diagram types the board has no use for, as `web/vite.config.js` already does for elkjs, cytoscape and katex; or raise `build.chunkSizeWarningLimit` with a comment saying the large chunks are lazy and the initial bundle has its own budget in `web/scripts/compress.mjs`.

**Done when:** `npm --prefix web run build` prints no chunk size warning, its `initial JavaScript` line stays within the 150 KB budget, and every Mermaid diagram type that renders today still renders.
