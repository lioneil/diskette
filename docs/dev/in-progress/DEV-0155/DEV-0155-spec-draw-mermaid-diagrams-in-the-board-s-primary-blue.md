# Draw Mermaid diagrams in the board's primary blue

## Problem

`renderDiagrams` in `web/src/composables/useMarkdown.js` calls `mermaid.initialize` with `theme: dark() ? 'dark' : 'default'`, so diagrams come out in Mermaid's stock purple and grey. `useMarkdown` paints only on mount and when its text changes (`onMounted(paint)` and `watch(() => [props.source, props.path, props.root], paint)`), so a theme switch leaves an open ticket's diagrams in the old theme's colours.

The board's tokens, in `web/src/styles/imago-tokens.css` (`:root` for light, `:root[data-theme="dark"]` and the `prefers-color-scheme: dark` block for dark):

| Token | Light | Dark |
|---|---|---|
| `--primary` | `#1848cc` | `#6690f5` |
| `--primary-soft` | `#e8eeff` | `#1b2b47` |
| `--text` | `#333333` | `#e8e7e4` |
| `--surface` | `#ffffff` | `#1d1d1d` |
| `--on-accent` | `#ffffff` | `#0c1a33` |

## Design

Approved by the user on 2026-11-12: soft fill with blue lines; series colours in shades of blue only; redraw on a theme switch.

- **Theme variables.** A new module, `web/src/composables/useDiagramTheme.js`, exports `useDiagramTheme(tokens, isDark)`: a pure function from token values (`{ primary, primarySoft, text, surface, onAccent }`, hex strings) to the `mermaid.initialize` options `{ theme: 'base', darkMode, themeVariables }`. `renderDiagrams` reads the tokens with `getComputedStyle(document.documentElement)` at draw time and passes the result to `mermaid.initialize`, keeping `startOnLoad`, `securityLevel`, `layout` and `suppressErrorRendering` as they are.
  - Nodes: `primaryColor` = `--primary-soft`, `primaryBorderColor` and `lineColor` = `--primary`, `primaryTextColor` and `textColor` = `--text`, `background` = `--surface`. Secondary and tertiary fills (subgraphs, notes, alternate rows) use shades between `--primary-soft` and `--surface`, so nothing reverts to Mermaid's purple.
  - Series: a cool categorical palette of six colours, primary blue first, used in this order for `pie1` to `pie6` and repeated for `pie7` to `pie12`, for `cScale0` to `cScale11`, and for the xy chart's `plotColorPalette` (a comma-separated string, which Mermaid splits). Hues are spread 40 degrees apart in OKLCH from green to magenta, and each hue has its own lightness so that the three closest hues (green, teal, sky) never share one:

    | Series | Hue | Light | Dark |
    |---|---|---|---|
    | 1 | blue (`--primary`) | `#1848cc` | `#6690f5` |
    | 2 | teal | `#006456` | `#00b3a2` |
    | 3 | violet | `#7f51b1` | `#e5b9ff` |
    | 4 | green | `#24812a` | `#96e995` |
    | 5 | magenta | `#801e61` | `#d372ad` |
    | 6 | sky | `#007bab` | `#4fe4ff` |

    Labels on series colours (`pieSectionTextColor`, `cScaleLabel0` to `cScaleLabel11`) are `--on-accent`: white in light (4.75:1 or better on every series colour) and `#0c1a33` in dark (5.60:1 or better). Every pair of the six is at least 0.125 apart in OKLab in light and 0.151 in dark. Pie slices are separated by a 2 px `--surface` outline (`pieStrokeColor`, `pieStrokeWidth`). The six are fixed values in `useDiagramTheme`, chosen for these two themes; only series 1 follows `--primary`. Chosen by the user on 2026-11-12, replacing the shades of blue: the mockup showed that a blue ladder whose labels reach 4.5:1 leaves neighbouring slices hard to tell apart. Mermaid colours gantt sections with `sectionBkgColor`, `altSectionBkgColor` and `sectionBkgColor2`, which stay tints between `--primary-soft` and `--surface`.
- **Redraw.** `useMarkdown` repaints when the theme changes: a `MutationObserver` on `document.documentElement`'s `data-theme` attribute, and a `change` listener on `matchMedia('(prefers-color-scheme: dark)')`, both removed in the existing `onScopeDispose`. A repaint is the existing `paint()`.
- **Own themes.** A diagram's `%%{init: ...}%%` directive is applied by Mermaid after `initialize`, so it keeps working unchanged.

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone reading a ticket with a diagram, I want its nodes, lines and slices in the board's blue, so that diagrams look like part of the board. | Mermaid's stock purple and grey | this ticket |
| US-2 | As someone reading in the dark theme, I want the dark theme's blues, with labels I can read. | Mermaid's stock `dark` theme | this ticket |
| US-3 | As someone who switches theme with a ticket open, I want its diagrams to redraw in the new theme within about 300 ms. | They keep the old colours until the ticket reopens | this ticket |
| US-4 | As a writer who sets a diagram's own theme with a `%%{init: ...}%%` line, I want my choice kept. | Mermaid applies it | exists: Mermaid's directive handling |

## Acceptance Criteria

The ticket's seven criteria, restated:

1. Diagrams draw with Mermaid's `base` theme and the token-derived variables above, with `darkMode` in the dark theme. (US-1, US-2)
2. Series colours are the six-colour cool palette in the Design, primary blue first, in both themes. (US-1, US-2)
3. Label text reaches at least 4.5:1 contrast on the node fill and on every series colour, in both themes. (US-2)
4. A theme change redraws an open ticket's diagrams within about 300 ms, with no reload. (US-3)
5. A diagram's own `%%{init: ...}%%` theme is kept. (US-4)
6. Every diagram type that renders before the change still renders, in both themes.
7. Vitest covers `useDiagramTheme` and the redraw.

## Verification Plan

### VP-1: Theme variables (covers AC 1, 2, 3, 7)
- **Preconditions:** `npm ci` in `web/`.
- **Expectations:** `useDiagramTheme` maps non-round token values to the variables above, the shades step evenly, and every label colour meets 4.5:1 on its fill.
- **Verified when:** the Vitest file for `useDiagramTheme` passes, including a case with token values off the board's own (such as `#2a5bd7` and `#eef2fd`), a dark case, and a contrast assertion over every series colour; `npm run lint` and `npm test` exit 0.

### VP-2: Diagrams in the built board (covers AC 1, 2, 3, 5, 6)
- **Preconditions:** the branch built and embedded, serving DEV-0038's scratch project (`DEV-0001`, one Mermaid block per type), plus one block with a `%%{init: {'theme': 'forest'}}%%` line.
- **Expectations:** diagrams draw in the board's blues in both themes; the `forest` block keeps Mermaid's forest theme; the types that rendered before still render.
- **Verified when:** in the light and the dark theme, the flowchart's node fill and stroke read as the theme's `--primary-soft` and `--primary`, the pie's slices are shades of blue, the forest block is green, and the 30 types that rendered before the change render.

### VP-3: Redraw on a theme switch (covers AC 4, 7)
- **Preconditions:** the same served board with `DEV-0001` open.
- **Expectations:** switching the theme in Settings, or the system theme while the board follows it, redraws the diagrams.
- **Verified when:** the Vitest case for the redraw passes, and in the browser the flowchart's node fill changes from `#e8eeff` to `#1b2b47` within about 300 ms of choosing Dark in Settings, without a reload.
