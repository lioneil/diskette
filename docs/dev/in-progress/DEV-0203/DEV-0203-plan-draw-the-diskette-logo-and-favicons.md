# Draw the Diskette logo and favicons

**Goal:** Ship the user's floppy mark as brand files, tab icons and an app bar mark, with dark versions made by recoloring the SVGs.

**Architecture:** The four brand SVGs and `favicon.svg` are text edits of the user's originals in `docs/assets/branding/`. The ICO frames and the touch icon are rendered once with headless Chrome and packed with ImageMagick, and every output is committed. The app bar mark is an inline SVG component whose outline color is a new theme token, `--brand-ink`.

**Tech stack:** SVG, headless Google Chrome (`/usr/bin/google-chrome`), ImageMagick 6 (`convert`, `identify`), Vue 3 single file components, the board's CSS tokens.

## Global constraints

- Colors: ink `#020202`, cream `#f2e9cf`. The seven rainbow bands keep their fills: `#4c994f`, `#87bc46`, `#f9c327`, `#e07b29`, `#c5424d`, `#824983`, `#705393`.
- The heavier line is a stroke of 5 units, in the outline color, with `stroke-linejoin: round`, on the three outline paths of the 164 unit mark. It is used by `favicon.svg`, the 16 and 32 px ICO frames and the app bar mark. The brand files, the 48 px ICO frame and the touch icon keep the line as drawn.
- The user's originals `logo.svg`, `logo.alt.svg` and `wordmark.svg` stay byte for byte as delivered, in `docs/assets/branding/source/`.
- The visible changes the user approved, and no others: the mark before the project name in the app bar (22 px, ink on Light and Retro Light, cream on Dark and Retro Dark), the tab icon, the touch icon, and the four brand files as the mockup at `docs/dev/in-progress/DEV-0203/mockup/index.html` shows them with the picks: dark outline cream, line +5, ICO with a cream disk body, plain mark in the app bar with the brand's colors, sticker wordmark, a medium letter edge, cream touch icon.
- No new test (CLAUDE.md, Testing effort). No server, API, CLI or MCP change.
- No ticket code, phase or task label in any source file, comment or commit message. Commits are a Conventional Commits subject only, with no trailer and no attribution.

## Code grounding

- Create: `docs/assets/branding/source/logo.svg`, `source/logo.alt.svg`, `source/wordmark.svg`: the user's originals, moved unchanged from `docs/assets/branding/`.
  - Reuse: the files are the art; nothing is redrawn.
- Create: `docs/assets/branding/diskette-mark-light.svg` and `diskette-mark-dark.svg`: the plain mark (`logo.alt.svg`) with an ink or a cream outline.
  - Reuse: text edits of `source/logo.alt.svg`: the editor's clean-up and an explicit outline fill.
- Create: `docs/assets/branding/diskette-wordmark-light.svg` and `diskette-wordmark-dark.svg`: the sticker wordmark with the letter edge; the dark one adds a cream edge.
  - Reuse: text edits of `source/wordmark.svg`: the editor's clean-up, the outline fill, the letter edge and, for dark, the cream edges.
- Create: `docs/dev/in-progress/DEV-0203/mockup/files.html`: a review page that shows the four committed files on white and on `#0d1117` with `<img>` tags.
- Create: `web/public/favicon.svg`, `web/public/favicon.ico`, `web/public/apple-touch-icon.png`: the tab icons and the touch icon.
  - Layers: the server serves them with no change. `asset` in `internal/httpserver/assets.go` serves any file at the root of the web build, sets `Content-Type` from `mime.TypeByExtension` and `Cache-Control: no-cache`, and `http.ServeContent` sniffs `image/x-icon` for an ICO when the system MIME table has no `.ico` entry. `assets_test.go` (`favicon.svg` in its fixture) covers a root file. Vite copies `web/public/` to the build root, as it does for `web/public/fonts/`.
- Modify: `web/index.html`: three `<link>` tags in `<head>`, after the font `preload` link.
- Create: `web/src/components/brand/BrandMark.vue`: the light mark as inline SVG, its outline from `var(--brand-ink)`.
  - Props: none. The mark has no option; a factory prop would be unused.
  - Reuse: the icon components in `web/src/components/icons/` (such as `IconArchive.vue`) are inline SVG with `aria-hidden="true"`; `BrandMark.vue` follows their shape. It is a new component because the mark is the project's own art with fixed band colors, which the Lucide icon format (one `currentColor` stroke) cannot draw.
  - Tier and composition: an atom, a native `<svg>` with `<rect>` and `<path>` children. No control or container draws SVG art.
  - Classes: `brand-mark` on the root and `brand-mark-outline` on the three outline paths. `grep -rn "brand-mark" web/src` finds nothing today.
  - Events and docs: no emits and no props. A block comment in `<script setup>` says what it draws, as `Brand.vue` has.
  - Icons: checked `web/src/components/icons/`; no floppy with a rainbow label exists. `IconSave.vue` is the Lucide save icon the retro theme items use, a different drawing.
  - Tests: none, under Testing effort (UI with no tricky behavior).
  - Layers: web board only.
- Modify: `web/src/components/brand/Brand.vue`: render `<BrandMark />` first inside the `Flex`, before `<strong class="brand-name">`.
  - Reuse: the existing `Flex tag="span" align="center" gap="small"` holds the mark, the name and `TicketKeyBadge`; no new container.
  - Classes: none added.
  - Shared defaults: none changed.
- Modify: `web/src/styles/imago-tokens.css`: add `--brand-ink: #020202;` to the light `:root` block (beside `--heading: #1b2b52;`, line 22), and `--brand-ink: #f2e9cf;` to the `@media (prefers-color-scheme: dark)` block `:root:not([data-theme="light"])` (beside `--heading: #c0d0f5;`, line 163) and to `:root[data-theme="dark"]` (beside `--heading: #c0d0f5;`, line 185).
- Modify: `web/src/styles/retro-tokens.css`: add `--brand-ink: #020202;` to `:root[data-theme='retro-light']` (beside `--heading: #1b2b52;`, line 37) and `--brand-ink: #f2e9cf;` to `:root[data-theme='retro-dark']` (beside `--heading: #c0d0f5;`, line 127). The retro light block needs its own value because the system dark block in `imago-tokens.css`, `:root:not([data-theme="light"])`, also matches a Retro Light page on a dark system.
  - Storage: none; the theme's existing `diskette.theme` key is unchanged.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-6, AC-7, AC-10 | VP-2 | Task 2; User Testing Guide steps 1 and 2 |
| US-2 | AC-8, AC-10 | VP-2 | Task 2; User Testing Guide step 3 |
| US-3 | AC-9, AC-10 | VP-2 | Task 2; User Testing Guide step 4 |
| US-4 | AC-11, AC-12, AC-13, AC-16, AC-17 | VP-3 | Tasks 3 and 4; User Testing Guide steps 5 to 13 |
| US-5 | AC-14, AC-15 | VP-3 | Tasks 3 and 4; User Testing Guide step 14 |
| US-6 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-16 | VP-1 | Task 1; User Testing Guide step 15 (the README itself is DEV-0084's) |

Confidence notes: the text edits mirror the transformations the mockup generator applied to the same three files on 2026-12-11, and the mockup rendered them correctly in Chrome. Untested: rendering a 16 px frame with `--window-size=200,200` and cropping it, and ImageMagick 6 writing a three frame ICO from PNGs; both are checked by Task 2's own `identify` step.

## Phase 1: Brand files and tab icons

The brand folder and the three tab files. This slice ships on its own: the tab shows the mark before the app bar changes.

### Task 1: Brand SVGs

**Kind:** peripheral (static art files)
**Breaking cases:** the dark wordmark on `#0d1117`: the disk outline's top-left stroke and the tops of the letters `d`, `k` and `t`, which leave the cream patch, still show with a cream edge (targets a cream edge missing from one path); the mark and the wordmark inlined on one page share no id (targets the editor's `_clip1` and `_clip2` ids).

**Files:**

- Create: `docs/assets/branding/source/logo.svg`, `source/logo.alt.svg`, `source/wordmark.svg` (moved)
- Create: `docs/assets/branding/diskette-mark-light.svg`, `diskette-mark-dark.svg`, `diskette-wordmark-light.svg`, `diskette-wordmark-dark.svg`
- Create: `docs/dev/in-progress/DEV-0203/mockup/files.html`

**Interfaces:**

- Consumes: the three originals, untracked in `docs/assets/branding/` on the branch `feature/DEV-0203-diskette-logo-and-favicons`.
- Produces: the four SVGs that Task 2 and Task 3 copy path data from.

- [x] **Step 1: Move the originals.** From the repository root:

  ```
  mkdir docs/assets/branding/source
  mv docs/assets/branding/logo.svg docs/assets/branding/logo.alt.svg docs/assets/branding/wordmark.svg docs/assets/branding/source/
  sha256sum docs/assets/branding/source/*.svg
  ```

  Record the three hashes in the task report; they must not change.

- [x] **Step 2: Clean-up common to all four files.** Starting from a copy of the original, apply each edit:
  - Remove the `<?xml ...?>` declaration and the `<!DOCTYPE ...>`.
  - Remove the root attributes `xmlns:serif="http://www.serif.com/"`, `xmlns:xlink="http://www.w3.org/1999/xlink"` and `xml:space="preserve"`.
  - Replace `width="100%" height="100%"` with the view box's size: `width="164" height="164"` for the mark (`viewBox="0 0 164 164"`) and `width="792" height="208"` for the wordmark (`viewBox="0 0 792 208"`).
  - Remove the `<clipPath id="_clip1">...</clipPath>` element and change `<g clip-path="url(#_clip1)">` to `<g>`.
  - Give the three outline paths in that group (the shutter slot, the disk body, the shutter) an explicit fill. Two of them have only `style="fill-rule:nonzero;"` and draw black by default; the body has `style="fill:#020202;fill-rule:nonzero;"`. Each becomes `style="fill:<outline color>;fill-rule:nonzero;"`.

- [x] **Step 3: Write the two marks** from `source/logo.alt.svg` with Step 2's edits: `diskette-mark-light.svg` with the outline color `#020202`, and `diskette-mark-dark.svg` with `#f2e9cf`. Nothing else changes; the seven `<rect>` bands keep their fills.

- [x] **Step 4: Write the light wordmark** from `source/wordmark.svg` with Step 2's edits and the outline color `#020202`. Then:
  - Rename the letters' clip path id `_clip2` to `wordmark-letters`, in the `<clipPath>` and in `clip-path="url(#...)"`.
  - Add the letter edge: inside `<g transform="matrix(2.14655,0,0,2.14655,-700.784,-320.517)">`, right after `</clipPath>`, insert a path with the same `d` as the clip path's `<path>`, so it is painted before the clipped bands and only its outer half shows:

    ```
    <path d="<the clip path's d>" style="fill:none;stroke:#020202;stroke-width:5;stroke-linejoin:round;"/>
    ```

  The four cream patches (`style="fill:#f2e9cf;"`) and the seven bands stay as they are.

- [x] **Step 5: Write the dark wordmark** as a copy of `diskette-wordmark-light.svg` with two cream edges painted under the ink:
  - Immediately before the band `<g>` (after the three cream patches that precede it), insert the same three outline paths again with `style="fill:#f2e9cf;stroke:#f2e9cf;stroke-width:8;stroke-linejoin:round;"`, so the bands cover the edge inside the label window.
  - In the letters' transform group, before the letter edge path from Step 4, insert the clip path's `d` again with `style="fill:none;stroke:#f2e9cf;stroke-width:9;stroke-linejoin:round;"`.

- [x] **Step 6: Write the review page** `docs/dev/in-progress/DEV-0203/mockup/files.html`: a plain HTML page with two panels side by side, one on `#ffffff` and one on `#0d1117`. The white panel shows `diskette-mark-light.svg` at 160 px tall and `diskette-wordmark-light.svg` at 96 px tall; the dark panel shows the two dark files at the same sizes. Each `<img>` uses a relative path such as `../../../../assets/branding/diskette-mark-light.svg` and has an `alt` naming the file.

- [x] **Step 7: Check the files.**

  ```
  sha256sum docs/assets/branding/source/*.svg
  grep -c "_clip1\|DOCTYPE\|serif\|100%" docs/assets/branding/diskette-*.svg
  ```

  The hashes equal Step 1's and every count is 0. Render `files.html` with headless Chrome and look at the screenshot:

  ```
  google-chrome --headless=new --disable-gpu --allow-file-access-from-files --hide-scrollbars --window-size=1400,500 --screenshot=/tmp/brand-files.png file://$PWD/docs/dev/in-progress/DEV-0203/mockup/files.html
  ```

  Expect the four files to match the mockup's README and mark previews: ink outline on white, cream outline on dark, a black edge on every letter, and on the dark wordmark a cream edge where the disk outline and the letter tops leave the patch.

- [x] **Step 8: Commit.**

  ```
  git add docs/assets/branding docs/dev/in-progress/DEV-0203/mockup/files.html
  git commit -m "feat: add the Diskette mark and wordmark in light and dark"
  ```

### Task 2: Tab icons and touch icon

**Kind:** peripheral (static files and three link tags)
**Breaking cases:** a dark system scheme: the tab shows the cream outline (targets an inline `style` fill on a path that overrides the `<style>` block's media rule); Chrome with all three links: the tab uses `favicon.svg` (targets a link order or `sizes` value that makes Chrome prefer the ICO).

**Files:**

- Create: `web/public/favicon.svg`, `web/public/favicon.ico`, `web/public/apple-touch-icon.png`
- Modify: `web/index.html`

**Interfaces:**

- Consumes: `docs/assets/branding/diskette-mark-light.svg` from Task 1: `viewBox="0 0 164 164"`, seven `<rect>` bands, three outline paths with `style="fill:#020202;fill-rule:nonzero;"`.
- Produces: `/favicon.svg`, `/favicon.ico`, `/apple-touch-icon.png` at the root of the web build.

- [x] **Step 1: Write `web/public/favicon.svg`** from `diskette-mark-light.svg`. The three outline paths drop the `fill` from their `style` (they keep `style="fill-rule:nonzero;"`) and take `class="ink"`, and a `<style>` element is the root's first child:

  ```
  <style>
    .ink { fill: #020202; stroke: #020202; stroke-width: 5; stroke-linejoin: round; }
    @media (prefers-color-scheme: dark) {
      .ink { fill: #f2e9cf; stroke: #f2e9cf; }
    }
  </style>
  ```

- [x] **Step 2: Render the ICO frames** in a scratch folder outside the repository. For each size N in 16, 32 and 48, write `frame-N.html`:

  ```
  <!doctype html>
  <html>
    <body style="margin:0;background:transparent">
      <svg width="N" height="N" viewBox="0 0 164 164">
        <path d="M10,8 L117,8 L153,46 L157,148 L150,155 L10,153 L7,150 Z" fill="#f2e9cf"/>
        (the seven bands and the three outline paths of diskette-mark-light.svg)
      </svg>
    </body>
  </html>
  ```

  The polygon is the cream disk body, painted first. At N 16 and 32 the outline paths also take `stroke:#020202;stroke-width:5;stroke-linejoin:round` in their style; at 48 they keep the line as drawn. Render and crop each frame at 1x:

  ```
  google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=200,200 --screenshot=shot-N.png file://<scratch>/frame-N.html
  convert shot-N.png -crop NxN+0+0 +repage frame-N.png
  ```

  Pack them:

  ```
  convert frame-16.png frame-32.png frame-48.png web/public/favicon.ico
  ```

- [x] **Step 3: Render the touch icon** the same way from `touch.html`, whose body holds a 180 px square:

  ```
  <svg width="180" height="180" viewBox="0 0 180 180">
    <rect width="180" height="180" fill="#f2e9cf"/>
    <svg x="23.4" y="23.4" width="133.2" height="133.2" viewBox="0 0 164 164">
      (the seven bands and the three outline paths of diskette-mark-light.svg, line as drawn)
    </svg>
  </svg>
  ```

  ```
  google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=200,200 --screenshot=shot-180.png file://<scratch>/touch.html
  convert shot-180.png -crop 180x180+0+0 +repage -background "#f2e9cf" -alpha remove -alpha off web/public/apple-touch-icon.png
  ```

- [x] **Step 4: Check the rasters.**

  ```
  identify web/public/favicon.ico
  identify -format "%wx%h %[channels]\n" web/public/apple-touch-icon.png
  ```

  Expect three ICO frames, `16x16`, `32x32` and `48x48`, and `180x180 srgb` with no alpha channel. Open each frame and the PNG enlarged (`convert web/public/favicon.ico[0] -filter point -resize 800% /tmp/ico16.png`) and compare with sections 2 and 5 of the mockup, `docs/dev/in-progress/DEV-0203/mockup/index.html`, with the picks Line weight +5 and Cream disk body.

- [x] **Step 5: Link the icons** in `web/index.html`, after the `<link rel="preload" ... eb-garamond ...>` line, in this order, with the file's existing self-closing style:

  ```
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  ```

- [x] **Step 6: Commit.**

  ```
  git add web/public/favicon.svg web/public/favicon.ico web/public/apple-touch-icon.png web/index.html
  git commit -m "feat(web): add the favicon and touch icon"
  ```

### Testing

- [x] **Unit** · N/A: static files; no logic.
- [x] **Feature** · N/A: the server change is none, and `internal/httpserver/assets_test.go` already covers serving a root file (`/favicon.svg`).
- [x] **Verification** · Spec VP-1 and VP-2, 2026-12-11: `make build`, a scratch project served on port 7731, headless Chrome renders and `identify`.
  - AC-1: pass (VP-1): four files, `width`/`height` equal to the view box, no `_clip1`, DOCTYPE, `serif` or `100%`.
  - AC-2: pass (VP-1): `source/` sizes 6214, 6331 and 15003 bytes, as delivered.
  - AC-3: pass (VP-1): dark mark outline cream on `#0d1117`.
  - AC-4: pass (VP-1): dark wordmark shows the cream edge where the disk and letter tops leave the patch.
  - AC-5: pass (VP-1): every letter has the ink edge in both wordmarks.
  - AC-6: pass (VP-2): `favicon.svg` outline pixel `#020202` in the light scheme.
  - AC-7: pass (VP-2): the same pixel `#f2e9cf` with Chrome forced dark; the real tab is User Testing Guide step 2.
  - AC-8: pass (VP-2): `/favicon.ico` 200 `image/vnd.microsoft.icon`, frames 16, 32 and 48 px with the cream body.
  - AC-9: pass (VP-2): `/apple-touch-icon.png` 200 `image/png`, 180x180, opaque.
  - AC-10: pass (VP-2): `/board` links the ICO, the SVG and the touch icon in that order.
  - AC-16: pass for the brand files (VP-1): ink 20.7:1 on white and 17.1:1 on the patch, cream 15.6:1 on `#0d1117`.

##### Manual *(covers VP-1, VP-2)*

1. Build the binary with the web build: `make build`.
2. Start the board in the foreground on the demo project, on port 7720:

   ```
   cd .dev/demo
   ../../diskette serve --port 7720
   ```

3. In another terminal, check the three files:

   ```
   curl -sI http://127.0.0.1:7720/favicon.svg
   curl -sI http://127.0.0.1:7720/favicon.ico
   curl -sI http://127.0.0.1:7720/apple-touch-icon.png
   ```

   Expect `200` and `image/svg+xml`, `image/x-icon` (or `image/vnd.microsoft.icon`) and `image/png`.
4. Open http://127.0.0.1:7720/board in Chrome with the system in light mode. Expect the tab to show the floppy with an ink outline.
5. Switch the system to dark mode. Expect the tab's outline to turn cream.
6. Open `docs/dev/in-progress/DEV-0203/mockup/files.html` in the browser. Expect the ink outline on white, the cream outline on dark, a black edge on every letter, and on the dark wordmark a cream edge where the disk outline and the letter tops leave the patch.
7. Cleanup: stop the server with Ctrl+C and switch the system back to its usual mode.

## Phase 2: App bar mark

The mark before the project name in the app bar, in the theme's brand colors. It ships on its own once Task 1's mark exists.

### Task 3: BrandMark and the brand token

**Kind:** peripheral (a decorative component and a token)
**Breaking cases:** Retro Light picked on a dark system: the outline is ink (targets the system dark block `:root:not([data-theme="light"])` matching a retro light page); System picked on a dark system: the outline is cream (targets the token missing from the media block).

**Files:**

- Create: `web/src/components/brand/BrandMark.vue`
- Modify: `web/src/components/brand/Brand.vue`
- Modify: `web/src/styles/imago-tokens.css`
- Modify: `web/src/styles/retro-tokens.css`

**Interfaces:**

- Consumes: `docs/assets/branding/diskette-mark-light.svg` from Task 1 (its seven `<rect>` bands and three outline path `d` values); the `useMeta()` composable's `meta` ref in `Brand.vue` (`{ name, key }`), unchanged.
- Produces: `BrandMark`, a component with no props and no emits; the token `--brand-ink`.

- [x] **Step 1: Add the token** `--brand-ink` to the five blocks, each beside the block's `--heading`:
  - `imago-tokens.css` light `:root` (line 22): `--brand-ink: #020202;`
  - `imago-tokens.css` `@media (prefers-color-scheme: dark)` `:root:not([data-theme="light"])` (line 163): `--brand-ink: #f2e9cf;`
  - `imago-tokens.css` `:root[data-theme="dark"]` (line 185): `--brand-ink: #f2e9cf;`
  - `retro-tokens.css` `:root[data-theme='retro-light']` (line 37): `--brand-ink: #020202;`
  - `retro-tokens.css` `:root[data-theme='retro-dark']` (line 127): `--brand-ink: #f2e9cf;`

  Lines 163 and 185 put several tokens on one line; add the token on that line, or a new line in the same block, following the block's style.

- [x] **Step 2: Write `BrandMark.vue`.** A `<script setup>` with only a block comment: "The Diskette mark, the floppy disk with the rainbow label, drawn before the project's name in the app bar. Its outline takes the theme's brand ink; the bands keep their colors." The template is one `<svg class="brand-mark" viewBox="0 0 164 164" aria-hidden="true" focusable="false">` holding the seven `<rect>` bands of `diskette-mark-light.svg` with their `x`, `y`, `width`, `height` and a `fill` attribute per band, then the three outline paths with `class="brand-mark-outline"` and their `d`, with no style. Scoped styles:

  ```
  .brand-mark {
    flex: none;
    width: 22px;
    height: 22px;
  }

  .brand-mark-outline {
    fill: var(--brand-ink);
    stroke: var(--brand-ink);
    stroke-width: 5;
    stroke-linejoin: round;
  }
  ```

- [x] **Step 3: Place it** in `Brand.vue`: import `BrandMark from '@/components/brand/BrandMark.vue'` with the other imports, and render `<BrandMark />` as the first child of the `Flex`, before `<strong class="brand-name">`. The `router-link`'s `aria-label`, the `v-if="meta"` and the `@media (max-width: 760px)` rule stay as they are.

- [x] **Step 4: Lint the touched files only** (the full suites run after sign-off):

  ```
  cd web
  npx eslint src/components/brand
  npx stylelint "src/components/brand/*.vue" "src/styles/imago-tokens.css" "src/styles/retro-tokens.css"
  npx prettier --check src/components/brand src/styles index.html
  ```

  Expect no output from eslint and stylelint, and `All matched files use Prettier code style!`. Fix the markup, never a suppression.

- [x] **Step 5: Check it in a real browser.** Run `make dev` in the foreground and open http://localhost:5173/board. In Settings, under Theme, pick each of Light, Dark, Retro Light and Retro Dark, and with the system in dark mode pick System and then Retro Light. Expect the mark 22 px tall before the project name, an ink outline on Light, Retro Light and Retro Light on a dark system, and a cream outline on Dark, Retro Dark and System on a dark system. Hover and focus the brand link: the mark takes no hover or focus style of its own and the focus ring wraps the whole link. Narrow the window to 390 px: the brand and its mark are hidden. In DevTools, the brand link's accessible name is unchanged and the `svg` is absent from the accessibility tree. Stop `make dev` with Ctrl+C.

- [x] **Step 6: Commit.**

  ```
  git add web/src/components/brand web/src/styles/imago-tokens.css web/src/styles/retro-tokens.css
  git commit -m "feat(web): show the Diskette mark in the app bar"
  ```

### Task 4: The mark as an illustration

**Kind:** peripheral (moving a decorative component and adding tokens)
**Breaking cases:** Retro Light on a dark system: the outline is still ink (targets `--illustration-ink` falling back to `currentColor`, the brand link's navy or pale blue, when `Brand.vue`'s class does not set it); the bands keep their seven colors in Dark (targets a band token defined only in a light block).

The whole-ticket review found `BrandMark.vue` breaking the coding guide (`docs/wiki/coding/vue/icons.md`, Illustrations: drawn artwork is a template-only component in `components/illustrations/`, colored and sized by the component that shows it; `docs/wiki/coding/vue/styling.md`, Tokens only: colors come from custom properties). The user chose the move on 2026-12-11.

**Files:**

- Create: `web/src/components/illustrations/IllustrationDiskette.vue`
- Delete: `web/src/components/brand/BrandMark.vue`
- Modify: `web/src/components/brand/Brand.vue`
- Modify: `web/src/styles/imago-tokens.css`

**Interfaces:**

- Consumes: `--brand-ink` (`#020202` light, `#f2e9cf` dark, already in `imago-tokens.css` and `retro-tokens.css`); the seven band `<rect>` geometries and the three outline path `d` values in `web/src/components/brand/BrandMark.vue`.
- Produces: `IllustrationDiskette`, a template-only component; the tokens `--brand-band-1` to `--brand-band-7`.

- [x] **Step 1: Add the band tokens** to the light `:root` block of `imago-tokens.css`, right after `--brand-ink`, each with the file's `ext:` marker on the first line of the group:

  ```
  --brand-band-1: #4c994f; /* ext: the Diskette mark's label bands, top to bottom, the same in every theme */
  --brand-band-2: #87bc46;
  --brand-band-3: #f9c327;
  --brand-band-4: #e07b29;
  --brand-band-5: #c5424d;
  --brand-band-6: #824983;
  --brand-band-7: #705393;
  ```

  No dark block or retro block sets them.

- [x] **Step 2: Write `IllustrationDiskette.vue`**, mirroring `web/src/components/illustrations/IllustrationPlug.vue`: no `<script>`; a source comment above the template, `<!-- The Diskette mark, drawn for the project; the source is docs/assets/branding/source/logo.alt.svg -->`; one `<svg viewBox="0 0 164 164" aria-hidden="true">` root with no class, no size and no `focusable`. Inside it, the seven `<rect>` bands of `BrandMark.vue` with their geometry, each with `fill="var(--brand-band-N)"`, N from 1 (top, `y="81.761"`) to 7 (bottom), then the three outline paths with their `d` and these attributes:

  ```
  fill="var(--illustration-ink, currentColor)"
  stroke="var(--illustration-ink, currentColor)"
  stroke-width="5"
  stroke-linejoin="round"
  ```

- [x] **Step 3: Use it in `Brand.vue`** and delete `BrandMark.vue`. Replace the `BrandMark` import with `import IllustrationDiskette from '@/components/illustrations/IllustrationDiskette.vue';` and `<BrandMark />` with `<IllustrationDiskette class="brand-mark" />`. Add the scoped class after `.brand`:

  ```
  .brand-mark {
    width: 22px;
    height: 22px;
    --illustration-ink: var(--brand-ink);
  }
  ```

  Update the component's comment to start "The Diskette mark, the project's name and its ticket key as a link to the board." and keep its sentence about loading and phone width. `git rm web/src/components/brand/BrandMark.vue`.

- [x] **Step 4: Lint the touched files:**

  ```
  cd web
  npx eslint src/components/brand src/components/illustrations
  npx stylelint "src/components/brand/*.vue" "src/components/illustrations/IllustrationDiskette.vue" src/styles/imago-tokens.css
  npx prettier --check src/components/brand src/components/illustrations src/styles
  ```

  Expect no findings. Fix the markup, never a suppression.

- [x] **Step 5: Check it in a real browser.** In Light, Dark, Retro Light and Retro Dark, and System and Retro Light on a dark system, the mark is 22 px before the project name with the seven bands, an ink outline on the light themes and a cream outline on the dark ones; at 390 px the brand is hidden; the `svg` is absent from the accessibility tree and the link's name is unchanged. Stop every server started.

- [x] **Step 6: Commit:** `refactor(web): draw the app bar mark as an illustration`

### Testing

- [x] **Unit** · N/A: a decorative component with no logic, under Testing effort.
- [x] **Feature** · N/A: no behavior beyond rendering, which the browser check covers.
- [x] **Verification** · Spec VP-3, 2026-12-11: `make build` at `db481391`, `./diskette serve --port 7733` on `.dev/demo`, headless Chrome driven over CDP with the theme in `diskette.theme` and `prefers-color-scheme` emulated.
  - AC-11: pass (VP-3): the link's first child is the `svg`, 22 by 22 px, seven bands, stroke 5px.
  - AC-12: pass (VP-3): outline `rgb(2, 2, 2)` on Light, Retro Light, System on a light scheme, and Retro Light on a dark scheme.
  - AC-13: pass (VP-3): outline `rgb(242, 233, 207)` on Dark, Retro Dark and System on a dark scheme.
  - AC-14: pass (VP-3): `aria-hidden="true"`, no image node in the accessibility tree.
  - AC-15: pass (VP-3): accessibility name `Select board, key SEL`, as before.
  - AC-16: pass (VP-3): outline against the bar 20.7:1 (white), 13.9:1 (`#1d1d1d`), 19.0:1 (`#f7f5f0`), 15.2:1 (`#141414`).
  - AC-17: pass (VP-3): at 390 px the brand link has `display: none`.

##### Manual *(covers VP-3)*

1. Start the dev board in the foreground: `make dev`.
2. Open http://localhost:5173/board.
3. Open Settings (the gear button in the app bar, named Settings) and pick Theme: Light. Expect the floppy, 22 px tall, before the project name, with an ink outline.
4. Pick Dark. Expect a cream outline.
5. Pick Retro Light. Expect an ink outline.
6. Pick Retro Dark. Expect a cream outline.
7. Switch the system to dark mode and pick System. Expect a cream outline. Pick Retro Light. Expect an ink outline.
8. In DevTools, open the Accessibility pane on the brand link. Expect the name `Select board, key SEL` as before and no node for the mark.
9. Narrow the window to 390 px. Expect the brand and the mark to be hidden.
10. Cleanup: pick your usual theme, switch the system back, stop `make dev` with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-11: driven once, 5 steps corrected and re-driven.*
*Needs you: Setup step 3 (start the board), and Walkthrough steps 1, 2, 10 and 11 (the real tab icon and your system's color scheme).*

### Setup

1. Built `./diskette` with the web build, `make build`, after the last code commit (done by the agent).
2. The demo project in `.dev/demo` is seeded: its name is Select and its key SEL (done by the agent; `scripts/dev-seed.sh .dev/demo ./diskette` seeds it again).
3. Start the board in the foreground in your own terminal, and leave it running for the walkthrough:

   ```
   cd .dev/demo
   ../../diskette serve --port 7720
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. With your system in light mode, open http://127.0.0.1:7720/board in Chrome. Expect the tab to show the floppy with a black outline and the rainbow label.
2. Switch your system to dark mode. Expect the tab's outline to turn cream. If the tab still shows black, reload the tab or switch away and back once, and say so in your notes.
3. Open http://127.0.0.1:7720/favicon.ico in a new tab. Expect the floppy with a cream body and a black outline.
4. Open http://127.0.0.1:7720/apple-touch-icon.png. Expect the floppy on a cream square with no transparent corners.
5. Back on the board tab, open Settings from the gear button in the app bar.
6. Open the Theme dropdown and pick Light. Expect the floppy before the project name Select in the app bar, about the height of the name, with a black outline. The app bar is dimmed behind the dialog.
7. Pick Dark. Expect the outline to turn cream.
8. Pick Retro Light. Expect a black outline.
9. Pick Retro Dark. Expect a cream outline.
10. Pick System while your system is dark. Expect a cream outline.
11. Switch your system to light. Expect a black outline.
12. Close Settings, then in DevTools device mode set the width to 390 px. Expect the project name and the floppy to be hidden.
13. Set the width back to full. Expect the floppy and the name again.
14. In DevTools, select the project name link in the Elements panel and open the Accessibility pane. Expect the name `Select board, key SEL` and no node for the floppy.
15. Open `file:///storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0203/mockup/files.html` in the browser. Expect the mark and the wordmark on white and on GitHub's dark gray `#0d1117`: a black edge on every letter, and on the dark wordmark a cream edge where the disk and the letter tops leave the patch, with the rainbow filling the label window.

### Cleanup

1. Stop the board with Ctrl+C in its terminal.
2. Pick your usual theme in Settings and your usual system color scheme.
