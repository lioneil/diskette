# Draw the tray icons and add make install

**Goal:** Commit Diskette's tray icons and app icons, drawn on the pixel grid from the mark, and add `make install` and `make uninstall`.

**Architecture:** Each tray size is a hand-drawn one-path SVG on its own pixel grid; the PNGs and ICO frames are rendered from them once with headless Chrome and packed with ImageMagick, and every output is committed in `assets/tray/` and `assets/app/`. Two new Makefile targets build the release binary and copy it to `$(DESTDIR)$(BINDIR)`.

**Tech stack:** SVG, headless Google Chrome (`/usr/bin/google-chrome`), ImageMagick 6 (`convert`, `identify`), GNU Make, coreutils `install`.

## Global constraints

- Tray icon: variant C, the striped label. The drafts `docs/dev/in-progress/DEV-0204/mockup/drafts/tray-C-16-black.svg`, `tray-C-24-black.svg` and `tray-C-32-black.svg` are the picks and are kept as drawn (2 stripes at 16 px, 3 at 24 px, 5 at 32 px).
- Colors: macOS templates black `#000000` with alpha only; `tray-light.ico` ink `#020202`; `tray-dark.ico` and every Linux file cream `#f2e9cf`.
- App icon: the draft `docs/dev/in-progress/DEV-0204/mockup/drafts/app-cream.svg`, the light mark over the cream disk polygon `10,8 117,8 153,46 157,148 150,155 10,153 7,150`, transparent outside the disk, line as drawn.
- `PREFIX ?= $(HOME)/.local`, `BINDIR ?= $(PREFIX)/bin`, `DESTDIR` prefixed to every installed path. `install` depends on `release`.
- No new test (CLAUDE.md, Testing effort). No Go, web, API, CLI or MCP change.
- No ticket code, phase or task label in any source file, Makefile comment or commit message. Commits are a Conventional Commits subject only, with no trailer and no attribution.
- No em dash or en dash anywhere. US spelling.

## Code grounding

- Create: `assets/tray/trayTemplate.png`, `trayTemplate@2x.png`, `tray-light.ico`, `tray-dark.ico`, `tray.svg`, `tray-22.png`, `tray-24.png`, `tray-48.png`: the tray icons.
  - Reuse: the drafts at 16, 24 and 32 px in `mockup/drafts/`, kept as drawn; the render and pack commands of `docs/wiki/brand.md` (Rendering the ICO and the touch icon), which made `web/public/favicon.ico`.
  - Tests: none, under Testing effort.
  - Layers: none yet; DEV-0230's tray embeds them.
- Create: `assets/tray/source/tray-16.svg`, `tray-20.svg`, `tray-22.svg`, `tray-24.svg`, `tray-32.svg`, `tray-48.svg`: the hand-drawn masters in black, one per size, from which every tray file is rendered. Committed so a later change edits the drawing, never a PNG.
  - Reuse: the three picked drafts for 16, 24 and 32 px; the 20, 22 and 48 px drawings follow their form.
  - Tests: none, under Testing effort.
  - Layers: none; the masters are image sources that no code reads.
- Create: `assets/app/diskette.svg`, `diskette-48.png`, `diskette-128.png`, `diskette-256.png`: the app icons.
  - Reuse: `mockup/drafts/app-cream.svg` and its 48, 128 and 256 px renders, checked against the criteria and renamed.
  - Tests: none, under Testing effort.
  - Layers: none; the app icons are image files that no code reads yet.
- Create: `docs/dev/in-progress/DEV-0204/check.html`: the check page of the committed files.
  - Reuse: the layout, strips and backgrounds of `mockup/index.html`, with the choice controls and the drafts left out.
  - Tests: none, under Testing effort.
  - Layers: none; a static page that no code reads.
- Modify: `Makefile`: `PREFIX` and `BINDIR` beside `DIR` and `API_PORT`, `install` and `uninstall` targets after `release`, both in `.PHONY`.
  - Reuse: `release` builds the binary as `./diskette`; `install` depends on it.
  - Tests: none, under Testing effort.
  - Layers: the Go build is unchanged.
- Modify: `README.md`: the Getting started section (after `make build`, the paragraph "That builds the web board and embeds it in `./diskette`. Put the binary on your `PATH`, then make a project.").
  - Reuse: the README's existing Getting started section and its fenced `bash` blocks.
  - Tests: none, under Testing effort.
  - Layers: none; documentation only.
- Modify: `docs/wiki/brand.md`: a Tray icons section and an App icons section, after "Rendering the ICO and the touch icon", and the two folders in "Where the files are".
  - Reuse: the favicon sections of the same page, whose render and check commands the tray section follows.
  - Tests: none, under Testing effort.
  - Layers: none; documentation only.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-10 | VP-1 | Tasks 1 and 3; User Testing Guide steps 1 to 4 |
| US-2 | AC-1, AC-3, AC-10 | VP-1 | Tasks 1 and 3; User Testing Guide steps 1 and 4 to 6 |
| US-3 | AC-1, AC-4, AC-10 | VP-1 | Tasks 1 and 3; User Testing Guide steps 1, 4 and 7 |
| US-4 | AC-5, AC-10 | VP-1 | Tasks 2 and 3; User Testing Guide step 8 |
| US-5 | AC-6, AC-7, AC-9 | VP-2 | Task 4; User Testing Guide steps 9 to 11 |
| US-6 | AC-6, AC-9 | VP-2 | Task 4; User Testing Guide step 12 |
| US-7 | AC-6 | VP-2 | Task 4; User Testing Guide step 13 |
| US-8 | AC-8, AC-9 | VP-2 | Task 4; User Testing Guide steps 14 and 15 |

Confidence notes: the drafts at 16, 24 and 32 px rendered crisp in the check page on 2026-12-12, and the favicon commands made a valid ICO in DEV-0203. Untested: an ICO with a 20 px frame from ImageMagick 6, checked by Task 1's own `identify` step.

## Phase 1: Icons and the check page

### Task 1: Tray icons

**Kind:** peripheral (image files)
**Breaking cases:** the 20 and 22 px drawings, whose stripes and shutter must still fit with 1 px gaps at a size between the drafts (targets a stripe merging into the label edge); the dark ICO on a white page, where a half-transparent edge pixel would show a gray halo (targets anti-aliasing in the render).

**Files:**
- Create: `assets/tray/source/tray-16.svg`, `tray-20.svg`, `tray-22.svg`, `tray-24.svg`, `tray-32.svg`, `tray-48.svg`
- Create: `assets/tray/trayTemplate.png`, `trayTemplate@2x.png`, `tray-light.ico`, `tray-dark.ico`, `tray.svg`, `tray-22.png`, `tray-24.png`, `tray-48.png`

- [x] **Step 1: Masters.** Copy the 16, 24 and 32 px drafts to `assets/tray/source/tray-16.svg`, `tray-24.svg` and `tray-32.svg` unchanged. Draw `tray-20.svg`, `tray-22.svg` and `tray-48.svg` in the same form: one `<path fill="#000000" fill-rule="evenodd">` on a view box of the size, `shape-rendering="crispEdges"`, whole-number coordinates only, the body with a 1 or 2 px margin and the top right corner cut in one pixel steps, the shutter hole with its solid slot, and the label window with 1 px stripes inset 1 px from its sides, 1 px apart, as many as fit (3 at 20 and 22 px, 7 at 48 px, one per band). At 48 px the outline and the slot may be 2 or 3 px wide, in proportion to the 32 px drawing.
- [x] **Step 2: Render.** For each size and color, render the master with the fill recolored, at 1x on a transparent background, and crop, with the commands of `docs/wiki/brand.md`. The crop also thresholds the alpha, so every pixel is fully opaque or fully transparent, and sets every transparent pixel's color to 0:

  ```
  google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=200,200 --screenshot=shot-16.png file:///path/to/frame-16.html
  convert shot-16.png -crop 16x16+0+0 +repage -channel A -threshold 50% +channel -background black -alpha background frame-16.png
  ```
- [x] **Step 3: Pack.** `trayTemplate.png` (16, black), `trayTemplate@2x.png` (32, black), `tray-22.png`, `tray-24.png`, `tray-48.png` (cream); `tray-light.ico` from the 16, 20, 24 and 32 px renders in ink and `tray-dark.ico` from the same in cream. `tray.svg` is `source/tray-16.svg` with the fill set to `#f2e9cf`. Pack each ICO with:

  ```
  convert f16.png f20.png f24.png f32.png out.ico
  ```
- [x] **Step 4: Check.**

  ```
  identify assets/tray/*.png assets/tray/*.ico
  convert assets/tray/trayTemplate.png -channel RGB -separate -format "%[fx:maxima]\n" info:
  convert assets/tray/tray-dark.ico[0] -format %c histogram:info:-
  ```

  Expect 16x16 and 32x32 templates, four frames of 16, 20, 24 and 32 in each ICO, the Linux PNGs at 22, 24 and 48, a maximum of 0 in each template channel, and in the histograms only the glyph color and fully transparent pixels.
- [x] **Step 5: Commit:** `feat: add the tray icons`.

### Task 2: App icons

**Kind:** peripheral (image files)
**Breaking cases:** the 48 px render, where the line as drawn is about 1.5 px and must not turn gray (targets a render at the wrong scale); the corners outside the disk polygon, which must be transparent (targets a background left in the render).

**Files:**
- Create: `assets/app/diskette.svg`, `diskette-48.png`, `diskette-128.png`, `diskette-256.png`

- [x] **Step 1:** Copy `mockup/drafts/app-cream.svg` to `assets/app/diskette.svg` and the renders `app-cream-48.png`, `app-cream-128.png` and `app-cream-256.png` to `diskette-48.png`, `diskette-128.png` and `diskette-256.png`. Check the SVG has `width="164" height="164"` and its view box; re-render a PNG with the brand.md commands only if it fails the check below.
- [x] **Step 2: Check:**

  ```
  identify assets/app/*.png
  convert assets/app/diskette-256.png -format "%[fx:p{0,0}.a]" info:
  ```

  Expect 48x48, 128x128 and 256x256 with alpha from `identify`, and `0` from `convert`.
- [x] **Step 3: Commit:** `feat: add the app icons`.

### Task 3: Check page

**Kind:** peripheral (a review page)
**Breaking cases:** N/A: a static page; its check is a render.

**Files:**
- Create: `docs/dev/in-progress/DEV-0204/check.html`

- [x] **Step 1:** Build the page from `mockup/index.html`'s layout and strips, showing only the committed files through relative paths (`../../../../assets/tray/...`, `../../../../assets/app/...`): the templates on the light macOS bar and tinted white on the dark one, at 1x (`trayTemplate.png` at 16 CSS px) and 2x (`trayTemplate@2x.png` at 16 CSS px); the four frames of `tray-light.ico` on the light Windows taskbar and of `tray-dark.ico` on the dark one, each extracted with `convert` into `check/tray-light-16.png` to `tray-dark-32.png` and shown at its own CSS size (16 at 100%, 20 at 125%, 24 at 150%, 32 at 200%), because Chrome draws an ICO in an `img` from its largest frame; `tray.svg`, `tray-22.png`, `tray-24.png` and `tray-48.png` (the 2x, at 24 CSS px) on the Ubuntu top bar `#1d1d1d` and the dark KDE panel `#2a2e32`; the masters and `tray-48.png` magnified 8 times with `image-rendering: pixelated`; the app icons at 48, 128 and 256 px on a light launcher `#fafafa` and the dark app grid `#2c2c2c`. Title "Diskette tray and app icons"; no choice controls.
- [x] **Step 2:** Render it with headless Chrome at 1440 px wide and look at the screenshot: every image loads (no broken image), nothing overlaps.
- [x] **Step 3: Commit:** `docs: add the DEV-0204 icon check page` (a docs-only commit may name the code).

### Testing

- [x] **Unit** · N/A: image files, no logic (CLAUDE.md, Testing effort).
- [x] **Feature** · N/A: nothing runs the icons yet.
- [x] **Verification** · Spec VP-1, the user's confirmation excepted, which is the User Testing Guide's. Run 2026-12-12 on c782c63a: `identify` lists every size and frame; template channel maxima `0 0 0` for both; `tray-dark.ico` holds only `#F2E9CF` and fully transparent pixels; no fraction in the masters; `check.html` at 1440 px shows every file on every bar.
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-1)
  - AC-10: pass (VP-1), pending the user's confirmation on the check page. Re-run after the review fixes on eb6b4860: `tray-22.png` and `tray-48.png` hold only `#F2E9CF` and transparent pixels, no fraction in the masters, and the check page shows each ICO frame at its own size and `tray-48.png` as the Linux 2x (rehearsal, all 18 steps pass).

##### Manual *(covers VP-1)*

1. In the repository on the branch, run:

   ```
   identify assets/tray/*.png assets/tray/*.ico assets/app/*.png
   ```

2. Expect:

   ```
   trayTemplate.png 16x16
   trayTemplate@2x.png 32x32
   tray-22.png 22x22
   tray-24.png 24x24
   tray-48.png 48x48
   tray-light.ico and tray-dark.ico: four frames each, 16x16, 20x20, 24x24 and 32x32
   diskette-48.png, diskette-128.png and diskette-256.png: 48x48, 128x128 and 256x256
   ```

3. Run the check on each template and expect `0` for each channel:

   ```
   convert assets/tray/trayTemplate@2x.png -channel RGB -separate -format "%[fx:maxima]\n" info:
   ```

4. Count the coordinates with a fraction in the masters:

   ```
   grep -ho 'd="[^"]*"' assets/tray/source/*.svg | grep -c '\.'
   ```

5. Expect `0`: no coordinate has a fraction.
6. Render `docs/dev/in-progress/DEV-0204/check.html` at 1440 px with headless Chrome and expect every strip to show its icon, with 2 stripes in the 16 px Windows frames, 3 in the 20 and 24 px frames and 5 in the 32 px frames.

## Phase 2: make install and the docs

### Task 4: make install and make uninstall

**Kind:** peripheral (build tooling)
**Breaking cases:** a `BINDIR` that does not exist yet (targets a copy into a missing folder); a `BINDIR` given with a trailing slash, such as `BINDIR=/tmp/x/bin/`, which must still install and must still match the PATH (targets the PATH test).

**Files:**
- Modify: `Makefile`
- Modify: `README.md`

- [x] **Step 1: Variables.** Below `API_PORT ?= 7710` and its comment, add, each with a one-line comment above it in the file's style:

  ```
  # Where make install puts the binary; set either on the command line.
  PREFIX ?= $(HOME)/.local
  BINDIR ?= $(PREFIX)/bin
  ```

  Add `install uninstall` to the `.PHONY` line.
- [x] **Step 2: Targets,** after `release`. The shell drops one trailing slash from `BINDIR` once and every line uses the result, with every path quoted:

  ```
  # Builds the release binary and installs it in BINDIR, under DESTDIR when it is set.
  # One trailing slash on BINDIR is dropped, and the hint is printed when BINDIR is not on the PATH.
  install: release
  	@dir="$(DESTDIR)$(BINDIR)"; dir="$${dir%/}"; bin="$(BINDIR)"; bin="$${bin%/}"; \
  	install -d "$$dir" && install -m 755 diskette "$$dir/diskette" && echo "Installed $$dir/diskette" && \
  	case ":$$PATH:" in *":$$bin:"*|*":$$bin/:"*) ;; *) printf '%s is not on your PATH. Add it in your shell profile:\n  export PATH="%s:$$PATH"\n' "$$bin" "$$bin" ;; esac

  # Removes the binary from BINDIR, under DESTDIR when it is set.
  uninstall:
  	@dir="$(DESTDIR)$(BINDIR)"; dir="$${dir%/}"; \
  	if [ -e "$$dir/diskette" ]; then rm -f "$$dir/diskette" && echo "Removed $$dir/diskette"; else echo "No diskette in $$dir"; fi
  ```

  The `printf` keeps `$PATH` literal in the printed hint (`$$PATH` inside single quotes reaches the shell as `$PATH` and `printf` prints it as text).
- [x] **Step 3: README.** Replace "That builds the web board and embeds it in `./diskette`. Put the binary on your `PATH`, then make a project." and the `make build` block before it with: `make install` in a block; one sentence saying it builds the web board, embeds it in the binary and installs it in `~/.local/bin`, which Ubuntu puts on the PATH, and prints how to add the folder when it is not on the PATH; a sentence and block for another folder, `make install BINDIR="$HOME/.diskette"`; a sentence and block for every user of the machine, `make release` then `sudo install -m 755 diskette /usr/local/bin/diskette`; a sentence and block for `make uninstall`, with the same `BINDIR` when one was given; then "Then make a project." leading to the existing `diskette init` paragraph. Keep the sentence before the block naming Go 1.26 and Node.js.
- [x] **Step 4: Run** each command of the Manual below into scratch folders under `/tmp/claude-1000/s/263099521534/scratchpad/install/`, never the real `~/.local/bin` or `~/.diskette`.
- [x] **Step 5: Commit:** `feat: add make install and make uninstall`.

### Task 5: Brand wiki

**Kind:** peripheral (docs)
**Breaking cases:** N/A: a wiki page.

**Files:**
- Modify: `docs/wiki/brand.md`

- [x] **Step 1:** In "Where the files are", add `assets/tray/` (the tray icons and their `source/` masters) and `assets/app/` (the app icons). After "Rendering the ICO and the touch icon", add "Tray icons": the striped label drawing, hand-drawn per size on the pixel grid, the table of files, sizes and colors from the spec's Design, that the Linux files are cream for the Ubuntu top bar, and the render, threshold and pack commands Task 1 used. Then "App icons": the mark on the cream disk, the four files, and that they are rendered as the touch icon is. Keep the page's style: one paragraph per line, commands in fenced blocks.
- [x] **Step 2: Commit:** `docs: describe the tray and app icons`.

### Testing

- [x] **Unit** · N/A: Makefile targets and docs (CLAUDE.md, Testing effort).
- [x] **Feature** · N/A: the Manual runs the targets.
- [x] **Verification** · Spec VP-2. Run 2026-12-12 on 4aa1c2b3: `make -n install` shows the copy to `/home/lioneil/.local/bin/diskette`; `make install BINDIR=` a scratch folder off the PATH installs a working binary with mode 755 and prints the hint with its `export` line; with the folder on the PATH and a trailing slash, no hint; `make uninstall` prints `Removed` and leaves the folder; the README's Getting started section shows `make install`, the `BINDIR` example, the `sudo install` copy and `make uninstall`. The `DESTDIR` staging ran in the implementer's Manual (`stage/usr/bin/diskette`).
  - AC-6: pass (VP-2)
  - AC-7: pass (VP-2)
  - AC-8: pass (VP-2)
  - AC-9: pass (VP-2)

##### Manual *(covers VP-2)*

1. Make the scratch folders:

   ```
   S=/tmp/claude-1000/s/263099521534/scratchpad/install
   mkdir -p "$S/home" "$S/stage"
   ```

2. Print the default target without installing (overriding `HOME` would also move Go's and npm's caches for the build):

   ```
   make -n install | grep -o '^dir="[^"]*"'
   ```

3. Expect the folder the recipe installs in:

   ```
   dir="/home/lioneil/.local/bin"
   ```

4. Install into a scratch folder that is not on the PATH, and expect `Installed` with the path, then the PATH hint with its `export` line:

   ```
   make install BINDIR="$S/home/bin"
   ```

5. Run the installed binary and read its mode, and expect the help text and `755`:

   ```
   "$S/home/bin/diskette" --help
   stat -c %a "$S/home/bin/diskette"
   ```

6. Install to a folder named with a trailing slash, already on the PATH, and expect one slash in the `Installed` line and no hint:

   ```
   PATH="$S/bin:$PATH" make install BINDIR="$S/bin/"
   ```

7. Stage under a `DESTDIR`, and expect the binary at `$S/stage/usr/bin/diskette`:

   ```
   make install DESTDIR="$S/stage" PREFIX=/usr
   ```

8. Uninstall each, and expect `Removed` and the folders kept:

   ```
   make uninstall BINDIR="$S/home/bin"
   make uninstall BINDIR="$S/bin/"
   make uninstall DESTDIR="$S/stage" PREFIX=/usr
   ls "$S/home/bin" "$S/bin" "$S/stage/usr/bin"
   ```

9. Uninstall from a folder with no binary, and expect `No diskette in` the folder and exit status 0:

   ```
   make uninstall BINDIR="$S/home/bin"
   ```

10. Clean up the scratch folder:

    ```
    rm -rf "$S"
    ```

## User Testing Guide

*Rehearsed 2026-12-12: driven once, 0 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. The branch `feature/DEV-0204-tray-icons-and-make-install` is checked out in `/storage/development/lioneil/diskette`. Go 1.26 and Node.js are installed, as the README names.

### Walkthrough *(covers VP-1, VP-2)*

1. Open `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0204/check.html` in your browser.
2. In the macOS row, expect the striped disk in black on the light menu bar and in white on the dark one, at 1x and 2x.
3. In the Pixel views, expect the 16 and 32 px drawings with crisp square pixels, two stripes at 16 px and five at 32 px.
4. In the Pixel views, look at the 20, 22 and 48 px drawings, which you have not seen before. Expect three stripes at 20 and 22 px and seven at 48 px, the shutter hole and the label window with the same left edge, and a weight that steps up evenly from 16 to 24 px.
5. In the light Windows taskbar card, expect the ink disk in four strips, each its own frame of `tray-light.ico`: 16 px at 100% with two stripes, 20 px at 125% and 24 px at 150% with three, and 32 px at 200% with five.
6. In the dark Windows taskbar card, expect the same four frames of `tray-dark.ico` in cream.
7. In the Linux cards, expect the cream disk on the Ubuntu top bar and the dark KDE panel at 1x (16, 22 and 24 px) and, as the 2x, `tray-48.png` at 24 CSS px.
8. In the App icons row, expect the full-color mark on its cream disk at 48, 128 and 256 px, on the light launcher and the dark app grid.
9. In a terminal in the repository, print where `make install` puts the binary by default, without installing:

   ```
   make -n install | grep -o '^dir="[^"]*"'
   ```

   Expect the folder in your home:

   ```
   dir="/home/lioneil/.local/bin"
   ```

10. Install into a folder of your choice that is not on your PATH. Each install builds the release binary first, which takes about a minute:

    ```
    make install BINDIR=/tmp/diskette-try/bin
    ```

    Expect `Installed` with the path, then the hint with the `export` line to add the folder:

    ```
    Installed /tmp/diskette-try/bin/diskette
    /tmp/diskette-try/bin is not on your PATH. Add it in your shell profile:
      export PATH="/tmp/diskette-try/bin:$PATH"
    ```

11. Run the installed binary and expect diskette's help:

    ```
    /tmp/diskette-try/bin/diskette --help
    ```

12. Install again with the folder on your PATH and `BINDIR` written with a trailing slash:

    ```
    PATH="/tmp/diskette-try/bin:$PATH" make install BINDIR=/tmp/diskette-try/bin/
    ```

    Expect one slash in the path and no PATH hint:

    ```
    Installed /tmp/diskette-try/bin/diskette
    ```

13. Stage for a package:

    ```
    make install DESTDIR=/tmp/diskette-try/stage PREFIX=/usr
    ```

    Expect the line below and no change outside the stage:

    ```
    Installed /tmp/diskette-try/stage/usr/bin/diskette
    ```

14. Remove the first install:

    ```
    make uninstall BINDIR=/tmp/diskette-try/bin
    ```

    Expect:

    ```
    Removed /tmp/diskette-try/bin/diskette
    ```

15. List the folder and expect it to still be there and empty:

    ```
    ls /tmp/diskette-try/bin
    ```

16. Read the README's Getting started section and expect `make install`, the `BINDIR` example, the `sudo install` copy and `make uninstall`.

### Cleanup

1. Remove the scratch folder:

   ```
   rm -rf /tmp/diskette-try
   ```
