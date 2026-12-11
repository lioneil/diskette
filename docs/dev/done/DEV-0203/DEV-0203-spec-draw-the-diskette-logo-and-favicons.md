# Draw the Diskette logo and favicons

Diskette gets its own mark, the hand-drawn floppy disk with a rainbow label that the user drew. The browser tab shows it from the first paint, in ink on a light tab strip and in cream on a dark one, with a `favicon.ico` for browsers without SVG icons and a cream touch icon for an iPhone home screen. The app bar shows the mark before the project name in all four themes. The brand folder `docs/assets/branding/` holds the mark and the wordmark in a light and a dark version, which the README (DEV-0084), the About page (DEV-0069) and the tray icons (DEV-0204) use.

## Decisions

All but the last were picked in the mockup in this ticket's `mockup/` folder on 2026-12-11.

- **Dark versions recolor the outline to cream `#f2e9cf`**, the color of the user's patch. Warm white `#e8e7e4`, the dark theme's text color, was rejected: the cream ties the dark files to the art.
- **The line is heavier at 32 px and below.** `favicon.svg`, the 16 and 32 px frames of `favicon.ico` and the app bar mark add a stroke of 5 units, in the mark's own 164 unit drawing, in the outline color. As drawn, the line is under 1 px at 16 px and turns gray. The +9 weight was rejected as too heavy at 32 px. The 48 px frame, the touch icon and the brand files keep the line as drawn.
- **`favicon.ico` draws a cream disk body** behind the outline, so its single drawing reads on a light and a dark tab strip. The ink outline alone was rejected because it disappears on a dark strip, and a cream edge around the outline was rejected as busier at 16 px.
- **The app bar uses the plain mark**, `logo.alt.svg`. The sticker mark with the tilted patch was rejected: at 22 px the patch reads as a beige smear, and on a dark bar it needs an extra edge.
- **The app bar mark takes the brand's colors**, ink on the light themes and cream on the dark ones, through a new `--brand-ink` token. The project name's color, navy or pale blue, was rejected.
- **The app bar mark is an illustration**, `IllustrationDiskette.vue` in `components/illustrations/`, where the coding guide files drawn artwork: template only, sized and inked by the component that shows it. The user chose it after the whole-ticket review over `BrandMark.vue` in `components/brand/`, the ticket's first name for it. Its seven band colors are brand tokens, `--brand-band-1` to `--brand-band-7`, beside the guide's ink: the mark's rainbow has seven fixed colors where the guide's illustrations have two tones.
- **The wordmark is the sticker**, with the user's cream patches. The plain wordmark was rejected.
- **Every letter of the wordmark has an ink edge**, as heavy as the disk line, so each color band reads against it. Exempting the word as a logotype was rejected. The edge is a stroke of 5 units in the letters' own drawing, painted behind the letters so only its outer half shows.
- **The touch icon's background is cream.** White was rejected.
- **The brand folder is `docs/assets/branding/`**, where the user put the originals, which move unchanged into its `source/` folder. The ticket's first choice, `assets/brand/` at the repository root, was rejected.
- **No extra images.** PNG exports of the mark and wordmark and a GitHub social preview are out of scope.
- **The files are generated once and committed.** The SVGs are recolored as text and the ICO and PNG are rendered with headless Chrome and ImageMagick. A generator script in the repository and a Vite plugin were rejected: six static files from art that rarely changes need neither.

## User Stories

**US-1. As someone with many tabs open**, _I want the Diskette tab to show the floppy, light or dark with my browser_, **so that** _I can find it at a glance_. Where: this ticket.

**US-2. As someone whose browser has no SVG icons**, _I want a `favicon.ico` that reads on a light and a dark tab strip_, **so that** _the tab still shows the mark_. Where: this ticket.

**US-3. As someone who adds the board to an iPhone home screen**, _I want a cream touch icon_, **so that** _the icon shows the mark on its own background_. Where: this ticket.

**US-4. As a board user**, _I want the mark before the project name in the app bar, in all four themes_, **so that** _the board reads as Diskette_. Where: this ticket.

**US-5. As a screen reader user**, _I want the brand link's name unchanged and the mark skipped_, **so that** _the app bar announces what it did before_. Where: this ticket.

**US-6. As a visitor to the repository**, _I want the wordmark at the top of the README, light or dark with GitHub's theme_, **so that** _I recognize the project_. Where: the files in this ticket; the README places them in DEV-0084.

## Acceptance Criteria

- AC-1: The brand folder `docs/assets/branding/` shall hold `diskette-mark-light.svg`, `diskette-mark-dark.svg`, `diskette-wordmark-light.svg` and `diskette-wordmark-dark.svg`, each with its view box's width and height in its `width` and `height`. (US-6)
- AC-2: The brand folder shall keep the user's three original files, unchanged, in `docs/assets/branding/source/`. (US-6)
- AC-3: The dark mark shall draw its outline in cream `#f2e9cf`, with the rainbow's seven colors unchanged. (US-6)
- AC-4: The dark wordmark shall draw a cream edge behind the ink outline of the disk and of the letters, so the outline reads where it leaves a patch, with the rainbow's seven colors unchanged. (US-6)
- AC-5: Each wordmark shall draw an ink edge around every letter, as heavy as the disk line. (US-6)
- AC-6: While the browser's color scheme is light, the tab icon `/favicon.svg` shall draw the outline in ink `#020202` at the heavier weight. (US-1)
- AC-7: While the browser's color scheme is dark, the tab icon `/favicon.svg` shall draw the outline in cream `#f2e9cf` at the heavier weight. (US-1)
- AC-8: The server shall serve `/favicon.ico` with frames of 16, 32 and 48 px, each a cream disk body inside the ink outline, the 16 and 32 px frames at the heavier weight. (US-2)
- AC-9: The server shall serve `/apple-touch-icon.png`, 180 by 180 px and opaque, with the mark as drawn on a cream background. (US-3)
- AC-10: `web/index.html` shall link `/favicon.ico`, `/favicon.svg` and `/apple-touch-icon.png`, so a browser with SVG icons shows `/favicon.svg`. (US-1, US-2, US-3)
- AC-11: When the project's details have loaded, the app bar's brand shall show the plain mark before the project name, 22 px tall beside the name's 19 px text, at the heavier weight. (US-4)
- AC-12: While the theme is Light or Retro light, or no theme is picked and the system scheme is light, the app bar mark shall draw its outline in ink `#020202`. (US-4)
- AC-13: While the theme is Dark or Retro dark, or no theme is picked and the system scheme is dark, the app bar mark shall draw its outline in cream `#f2e9cf`. (US-4)
- AC-14: The app bar mark shall carry `aria-hidden="true"`. (US-5)
- AC-15: The brand link's accessible name shall stay `<name> board, key <key>`. (US-5)
- AC-16: Every mark's outline shall keep a contrast of at least 3:1 against the app bar in all four themes and against the README's background in GitHub's light and dark theme. (US-4, US-6)
- AC-17: While the window is 760 px wide or narrower, the app bar shall hide the brand with its mark, as it does today. (US-4)

## Design

### Brand files

The four SVGs are made from the user's originals by text edits, with no new drawing. Each loses the XML declaration, the DOCTYPE, the editor's `serif` namespace, `xml:space` and the unused `xlink` namespace, and takes its view box's width and height in place of `100%`. Each file drops the `_clip1` clip path, whose rectangle covers the whole disk drawing and clips nothing.

- `diskette-mark-light.svg` is `logo.alt.svg` with the three outline paths filled ink `#020202`. Two of them have no fill today and draw black by default; they get the fill spelled out.
- `diskette-mark-dark.svg` is the same file with the three outline paths filled cream `#f2e9cf`.
- `diskette-wordmark-light.svg` is `wordmark.svg` with the outline paths filled ink and the letter edge added: the letters' clip path outline is drawn again with `fill: none`, `stroke: #020202`, `stroke-width: 5` and round joins, before the clipped color bands, inside the letters' transform group. The clip path's id is renamed `wordmark-letters` so it is unique on a page that inlines another SVG.
- `diskette-wordmark-dark.svg` is the light wordmark with a cream edge painted first: the disk outline paths again with a cream fill and an 8 unit cream stroke, and the letters' outline again with a cream stroke 4 units wider than the letter edge.

The user's `logo.svg`, `logo.alt.svg` and `wordmark.svg` move unchanged into `docs/assets/branding/source/`.

### Tab icons

Three files in `web/public/`, which Vite copies to the root of the build:

- `favicon.svg` is the light mark with the heavier line (a stroke of 5 in the outline color, round joins, on the three outline paths). A `<style>` block in the file gives the outline paths a class whose fill and stroke are ink, and a `@media (prefers-color-scheme: dark)` rule that turns them cream.
- `favicon.ico` holds 16, 32 and 48 px frames. Each frame is the light mark with a cream body behind the outline: the polygon `10,8 117,8 153,46 157,148 150,155 10,153 7,150` in the mark's units. The 16 and 32 px frames use the heavier line and the 48 px frame the line as drawn. The frames are rendered with headless Chrome at 1x and packed with ImageMagick.
- `apple-touch-icon.png` is 180 by 180 px: a cream square with the light mark as drawn, 74% of the square's width, centered. It has no transparency, since iOS fills transparent pixels with black.

`web/index.html` links them in this order, so a browser that supports SVG icons takes the SVG:

```
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

The server needs no change: `asset` in `internal/httpserver/assets.go` serves any file at the root of the build with the type from `mime.TypeByExtension` and `no-cache`, and `http.ServeContent` sniffs the ICO's type when the system's MIME table has no `.ico` entry.

### App bar mark

`IllustrationDiskette.vue` in `web/src/components/illustrations/` is the light mark as a template-only component, as `IllustrationPlug.vue` is: a source comment above the template, and one `<svg viewBox="0 0 164 164" aria-hidden="true">` root holding the seven bands, each with `fill="var(--brand-band-N)"` from 1 at the top to 7 at the bottom, and the three outline paths with `fill` and `stroke` from `var(--illustration-ink, currentColor)`, `stroke-width="5"` and `stroke-linejoin="round"`. It uses no ids and declares no size.

`Brand.vue` renders `<IllustrationDiskette class="brand-mark" />` first inside its `Flex`, before the name and `TicketKeyBadge`. Its scoped class `brand-mark` sets `width: 22px`, `height: 22px` and `--illustration-ink: var(--brand-ink)`. The link's `aria-label` and the 760 px rule that hides the brand are unchanged.

The token `--brand-ink` is `#020202` in the light `:root` block of `imago-tokens.css` and `#f2e9cf` in its dark blocks (the `prefers-color-scheme: dark` block and `[data-theme="dark"]`). `retro-tokens.css` sets it again in the `retro-light` block (`#020202`) and the `retro-dark` block (`#f2e9cf`), because the system dark block also matches a retro light page on a dark system. The band tokens `--brand-band-1` to `--brand-band-7` are `#4c994f`, `#87bc46`, `#f9c327`, `#e07b29`, `#c5424d`, `#824983` and `#705393`, once in the light `:root` block, the same in every theme. Each token added to `imago-tokens.css` carries the file's `/* ext: ... */` marker for a project addition.

### Testing

No new test, under the project's testing effort: the change adds no business logic, and the existing `assets_test.go` already covers serving a root file such as `/favicon.svg`. The app bar is checked in a real browser in all four themes and at 390 px.

## Verification Plan

### VP-1: Brand files (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-16)

- **Preconditions:** the branch is checked out.
- **Expectations:** the brand folder holds the four SVGs and the originals; each opens in a browser at its own size; the dark files change only the outline colors and edges.
- **Verified when:** `docs/assets/branding/` lists the four files and `source/` the three originals, byte for byte as the user delivered them; each SVG's `width` and `height` equal its view box; a render on white and on `#0d1117` shows the outline, the letter edges and the cream edges as the mockup does; the outline contrasts are at least 3:1 (ink 20.7:1 on white and 17.1:1 on the patch, cream 15.6:1 on `#0d1117`).

### VP-2: Tab icons (covers AC-6, AC-7, AC-8, AC-9, AC-10)

- **Preconditions:** the web build is made and `diskette serve` runs in the foreground on a scratch project.
- **Expectations:** the tab shows the SVG icon in the browser's scheme; the ICO and the touch icon are served and have the frames and size the criteria give.
- **Verified when:** the tab shows the ink outline with the browser in light mode and the cream outline in dark mode; `/favicon.ico` and `/apple-touch-icon.png` answer 200 with an image type; `identify` lists three ICO frames of 16, 32 and 48 px and one opaque 180 by 180 PNG; the page's head links the three files in the order the Design gives.

### VP-3: App bar mark (covers AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17)

- **Preconditions:** the board runs from a dev server or the build, on a project whose details load.
- **Expectations:** the mark shows before the name in every theme in the brand's colors, is hidden from assistive technology, and hides with the brand at phone width.
- **Verified when:** in Light, Dark, Retro light and Retro dark the mark is 22 px tall before the name, with an ink outline on the light themes and a cream one on the dark themes; the brand link's accessible name is unchanged and the mark is absent from the accessibility tree; at 390 px the brand is hidden; the outline's contrast against the bar is at least 3:1 in each theme (20.7, 13.9, 19.0 and 15.2 to 1).

## Amendments

- 2026-12-11, review: Design changed, no criterion changed. The app bar mark moved from `BrandMark.vue` in `components/brand/` to `IllustrationDiskette.vue` in `components/illustrations/`, its size and ink set by `Brand.vue` and its band colors from the new tokens `--brand-band-1` to `--brand-band-7`. The whole-ticket review found the component breaking the coding guide's illustration and tokens rules, and the user chose the move.
