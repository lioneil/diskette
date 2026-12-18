# Draw the tray icons and add make install

Diskette gets the icons a tray app needs on macOS, Windows and Linux, drawn by hand on the pixel grid from the mark, and the app icons the Linux app search shows. The files are committed in `assets/tray/` and `assets/app/` for the tray (DEV-0230) to embed and `make install` to copy; nothing shows them yet. `make install` builds the release binary and installs it on the user's PATH, in `~/.local/bin` unless the user names another folder, and `make uninstall` removes it.

## Decisions

The first three were picked on the check page in this ticket's `mockup/` folder on 2026-12-12.

- **The tray icon is variant C, the striped label:** the disk body filled, with its top right corner cut in steps, the shutter cut out as a hole with its slot left solid, and the label window cut out with 1 px stripes across it, 1 px apart, suggesting the seven bands in one color. The solid disk with an empty label (A) and the outline (B) were rejected.
- **On a dark background the glyph is cream `#f2e9cf`.** White was rejected: cream ties the tray to the dark brand files.
- **The app icon is the mark on its cream disk**, as `web/public/favicon.ico` draws it, transparent outside the disk. The transparent mark was rejected: its ink outline nearly vanishes on Ubuntu's dark app grid.
- **The Linux tray files are cream**, for the Ubuntu top bar, which is dark in both themes. A light KDE Plasma panel would need ink; the glyph is one color, so the tray code can recolor it, and DEV-0230 decides whether to.
- **The files are kept in `assets/tray/` and `assets/app/` at the repository root**, where a Go package can embed them and the Makefile can copy them. `docs/assets/branding/` keeps the brand art the README shows.
- **`PREFIX` defaults to `~/.local` and `BINDIR` to `$(PREFIX)/bin`.** The GNU default `/usr/local` was rejected because it needs root, and `~/.diskette` because `.diskette/` is each project's folder: `config.Find` in `internal/config/config.go` walks up from the working folder looking for `.diskette/config.yml`, so a user config there would make every folder under home a project.
- **`make install` always builds the release binary first**, so it never installs a stale or debug build. A system-wide install therefore builds as the user and copies with `sudo install`; `sudo make install PREFIX=/usr/local` was rejected because the build would run as root and leave root-owned files in `web/node_modules` and the web build.
- **Each size is drawn by hand.** A 16 px icon scaled from the 164 unit mark blurs; each tray size has its own drawing with whole-pixel edges.
- **The files are generated once and committed**, as the favicons were (`docs/wiki/brand.md`): no generator script in the repository.

## User Stories

**US-1. As a macOS user**, _I want a menu bar icon the system tints for a light and a dark menu bar_, **so that** _it matches the other menu bar icons_. Where: the files in this ticket; the tray shows them in DEV-0230.

**US-2. As a Windows user**, _I want a taskbar icon that reads on a light and a dark taskbar_, **so that** _I find Diskette in the notification area_. Where: the files in this ticket; the tray shows them in DEV-0230.

**US-3. As a Linux user**, _I want a panel icon that reads on Ubuntu's top bar_, **so that** _I find Diskette among the indicators_. Where: the files in this ticket; the tray shows them in DEV-0230.

**US-4. As a Linux user**, _I want Diskette's app icon in the app search_, **so that** _I launch it like any other app_. Where: the icons in this ticket; the launcher entry in DEV-0230.

**US-5. As someone building Diskette from source**, _I want `make install` to put the binary on my PATH_, **so that** _I run `diskette` from any folder without copying it by hand_. Where: this ticket.

**US-6. As someone who keeps binaries elsewhere**, _I want to name the install folder on the command line_, **so that** _the binary goes where my PATH already looks_. Where: this ticket.

**US-7. As a packager**, _I want `make install` to stage into a `DESTDIR`_, **so that** _I build a package without writing to the system_. Where: this ticket.

**US-8. As someone removing Diskette**, _I want `make uninstall` to remove what `make install` put there_, **so that** _nothing is left behind_. Where: this ticket.

## Acceptance Criteria

- AC-1: Every drawing of the Windows icons shall be variant C, drawn by hand at its own size with every edge on a whole pixel, at 16, 20, 24 and 32 px. The Linux tray icon shall be the hand-drawn mark with a cream fill `#f2e9cf`, a black outline `#020202` half a pixel heavier than the mark as drawn, and one white label in place of the bands, drawn at 16, 22, 24, 32 and 48 px. The macOS templates shall be the same mark's outline and label in black, with no fill, at 16 and 32 px. (US-1, US-2, US-3)
- AC-2: `assets/tray/` shall hold `trayTemplate.png` at 16 by 16 px and `trayTemplate@2x.png` at 32 by 32 px, each holding only black pixels with alpha. (US-1)
- AC-3: `assets/tray/` shall hold `tray-light.ico` with the glyph in ink `#020202` and `tray-dark.ico` with the glyph in cream `#f2e9cf`, each with frames of 16, 20, 24 and 32 px. (US-2)
- AC-4: `assets/tray/` shall hold `tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png` and `tray-48.png`, the Linux tray icon at those sizes, rendered from `source/mark-16.svg` to `source/mark-48.svg`. (US-3)
- AC-5: `assets/app/` shall hold `diskette.svg` and `diskette-48.png`, `diskette-128.png` and `diskette-256.png`: the light mark with the line as drawn, over the cream disk body, transparent outside the disk. (US-4)
- AC-6: When the user runs `make install`, the Makefile shall build the release binary and install it as `$(DESTDIR)$(BINDIR)/diskette` with mode 755, creating the folder when it is missing, with `PREFIX` defaulting to `$(HOME)/.local` and `BINDIR` to `$(PREFIX)/bin`. (US-5, US-6, US-7)
- AC-7: When `make install` has installed the binary, it shall print `Installed` and the path, and if `BINDIR` is not on the PATH, it shall also print that the folder is not on the PATH and how to add it, and exit 0. (US-5)
- AC-8: When the user runs `make uninstall`, the Makefile shall remove `$(DESTDIR)$(BINDIR)/diskette` and print `Removed` and the path, or print `No diskette in` and the folder when the file is not there, and remove nothing else. (US-8)
- AC-9: The README's Getting started section shall install with `make install`, and show the `BINDIR` override, the system-wide copy with `sudo install` and `make uninstall`. (US-5, US-6, US-8)
- AC-10: The check page in this ticket's folder shall show the committed files of `assets/tray/` on light and dark macOS menu bars and Windows taskbars, the Ubuntu top bar and a dark KDE panel at 1x and 2x, and those of `assets/app/` on a light and a dark launcher. (US-1, US-2, US-3, US-4)

## Design

### Tray drawings

Each size is one SVG path with `fill-rule="evenodd"` and `shape-rendering="crispEdges"` on a view box of that size, as the drafts in `mockup/drafts/` are: the body from a 1 or 2 px margin, its top right corner cut in one pixel steps, the shutter hole at the top left of center with the slot a solid bar on its left, and the label window in the lower half with 1 px stripes inset 1 px from its sides (2 px at 32 px), 1 px apart. The drafts at 16, 24 and 32 px are the picks and are kept as drawn: 2 stripes at 16 px, 3 at 24 px and 5 at 32 px. The 20, 22 and 48 px drawings follow the same proportions.

| File | Sizes | Color |
|---|---|---|
| `trayTemplate.png`, `trayTemplate@2x.png` | 16, 32 | the mark's outline and label, black `#000000` with alpha |
| `tray-light.ico` | 16, 20, 24, 32 | ink `#020202` |
| `tray-dark.ico` | 16, 20, 24, 32 | cream `#f2e9cf` |
| `tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png`, `tray-48.png` | 16, 22, 24, 32, 48 | the mark: cream fill `#f2e9cf`, ink outline `#020202`, white label |

The ICO frames are rendered from the pixel drawings with headless Chrome at 1x on a transparent background and packed with ImageMagick, as `docs/wiki/brand.md` describes for the favicons. Every transparent pixel is fully transparent, with no gray edge, since the drawings have no curves. The Linux PNGs and the macOS templates are rendered from the mark with `assets/tray/source/render.html`, as the same page describes.

### App icons

`diskette.svg` is the draft `mockup/drafts/app-cream.svg`: the light mark's markup over the cream polygon `10,8 117,8 153,46 157,148 150,155 10,153 7,150` in the 164 unit view box, with `width` and `height` of 164. The PNGs are rendered from it at 48, 128 and 256 px.

### make install

```
PREFIX ?= $(HOME)/.local
BINDIR ?= $(PREFIX)/bin

install: release
uninstall:
```

`install` depends on `release`, creates `$(DESTDIR)$(BINDIR)` with `install -d`, copies `diskette` there with `install -m 755`, and prints `Installed /home/me/.local/bin/diskette`. When `:$PATH:` does not contain `:$(BINDIR):`, it adds:

```
/home/me/.local/bin is not on your PATH. Add it in your shell profile:
  export PATH="/home/me/.local/bin:$PATH"
```

`uninstall` removes the one file and prints `Removed /home/me/.local/bin/diskette`, or `No diskette in /home/me/.local/bin` when the file is not there. Both targets drop a trailing slash from the folder before using it. Both are added to `.PHONY`. The README shows:

```
make install
make install BINDIR="$HOME/.diskette"
make uninstall
```

and, for every user of the machine:

```
make release
sudo install -m 755 diskette /usr/local/bin/diskette
```

The README writes `$HOME` in place of `~`, since a shell expands `~` after `=` in a make argument only in bash.

### Check page

`check.html` in this ticket's folder, beside `mockup/`, shows the committed files through relative paths into `assets/`, on the backgrounds of the draft page, at 1x and 2x, with the template images tinted white on the dark macOS bar.

### Testing

No new test, under the project's testing effort: the change adds image files and two Makefile targets. `identify` checks the sizes and frames, and the targets are run into scratch folders.

### Documentation

`docs/wiki/brand.md` gains the tray and app icons: where they are, the drawing rules, the colors and how each is rendered. The README's Getting started section uses `make install`.

## Verification Plan

### VP-1: Tray and app icons (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-10)

- **Preconditions:** the branch is checked out.
- **Expectations:** the two folders hold every file at the sizes and colors the criteria give, and the check page shows them readable on every bar.
- **Verified when:** `identify` lists 16 and 32 px for the templates, frames of 16, 20, 24 and 32 px in each ICO, 22, 24 and 48 px for the Linux PNGs and 48, 128 and 256 px for the app icons; every pixel of the two templates has red, green and blue of 0; the Windows and Linux files hold only their glyph color and transparency; each tray drawing's SVG path has only whole numbers; the check page rendered at 1440 px shows every file on every bar with nothing missing; the user confirms the icons on it.

### VP-2: make install (covers AC-6, AC-7, AC-8, AC-9)

- **Preconditions:** Go and Node.js as the README names, and scratch folders outside the repository.
- **Expectations:** the targets install to the default, a named folder and a staging folder, warn about a folder off the PATH, and remove only the binary.
- **Verified when:** `make -n install` shows the copy to `$HOME/.local/bin/diskette`; `make install BINDIR=<scratch>/bin`, a folder off the PATH, installs a working `diskette` with mode 755 and prints the PATH hint; `make install DESTDIR=<stage>` installs under the stage; a `BINDIR` already on the PATH prints no hint; `make uninstall` with the same variables removes each binary and leaves its folder; the README's Getting started section shows the commands the Design gives.

## Amendments

- 2026-12-12, review: AC-8 changed from "remove `$(DESTDIR)$(BINDIR)/diskette`, print `Removed` and the path, and remove nothing else" to also print `No diskette in` and the folder when the file is not there. The whole-ticket review found `Removed` printed for a folder with no binary, which hides a forgotten `BINDIR`.
- 2026-12-12, implementation: AC-10 changed from "the Ubuntu top bar and KDE panels" to "the Ubuntu top bar and a dark KDE panel". The Linux files are cream for dark panels, as the Decisions say, so a light KDE panel shows nothing the user picks between.
- 2026-12-19, bug DEV-0259: AC-1 changed from "Every tray drawing shall be variant C, drawn by hand at its own size with every edge on a whole pixel, at 16, 20, 22, 24, 32 and 48 px" to variant C for the macOS templates and the Windows icons, and the hand-drawn mark with a cream fill, a black outline and a white label for the Linux tray icon. AC-4 changed from "`tray.svg`, the 16 px drawing in cream with one fill, and `tray-22.png`, `tray-24.png` and `tray-48.png` in cream" to the Linux tray icon in `tray.svg` and at 16, 22, 24, 32 and 48 px. A 16 px panel shrank the 22 px cream drawing into a gray smear, and the user picked the mark's art in DEV-0259's mockup.
- 2026-12-19, review: AC-1 changed from variant C for "the macOS templates and the Windows icons" to variant C for the Windows icons, with the macOS templates drawn as the mark's outline and label in black. DEV-0259's approved mockup says the template becomes the mark's outline and label in black.
- 2026-12-19, review: AC-4 changed from "`tray.svg`, the 16 px Linux tray icon, and" the five PNGs to the five PNGs rendered from `source/mark-16.svg` to `source/mark-48.svg`. Nothing reads `tray.svg`, and its drawing is `source/mark-16.svg`. The Design table and `check.html` name `tray-16.png` and the five PNGs in place of `tray.svg` and the cream PNGs.
