# Tray icon blurs on a 16 px Linux panel

Bugfix plan. The Linux tray hands the panel one 22 px image, which a 16 px panel shrinks into a gray smear. The fix sends the panel the icon drawn at each size, and the user's picked art: the hand-drawn mark with a cream fill, a black outline and a white label, and the macOS templates drawn from the mark in black.

## Steps to reproduce

1. On Ubuntu 24.04 (GNOME Shell 46, X11, the Ubuntu AppIndicators extension with `icon-size` 0, so the panel's 16 px), run `diskette tray`.
2. Zoom into the top bar: the floppy's 1 px cream lines read `#757575` and `#595959`, with a `#3c3c3c` fringe lighter than the `#131313` panel (measured from the user's screenshot of 2026-12-19).

## Expected

The panel shows the Linux tray icon drawn at the size it asks for, with no scaling at 16, 22, 24, 32 and 48 px. The Linux tray icon and the notification icon are Diskette's hand-drawn mark (`docs/assets/branding/diskette-mark-dark.svg`): a black outline `#020202` on a cream fill `#f2e9cf`, the seven rainbow bands replaced by one white label, the outline half a pixel heavier than the mark as drawn, with no extra rim. The macOS template is the mark's outline and label in black, with no fill. The Windows icons are unchanged.

## Code grounding

- Create: `assets/tray/source/template-16.svg` and `template-32.svg`: the mark's outline and label in black, the masters of the macOS templates.
- Modify: `assets/tray/source/mark-16.svg`, `mark-22.svg`, `mark-24.svg`, `mark-32.svg` and `mark-48.svg`: the hand-drawn mark's label and outline, clipped to the box, one master per Linux size.
- Modify: `assets/tray/source/render.html`: computes the cream fill, draws each master over it and writes the PNGs; it mirrors the mockup's `inside()` and `mark()`.
- Modify: `assets/tray/tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png`, `tray-48.png`, `trayTemplate.png` and `trayTemplate@2x.png`: the rendered icons.
- Modify: `assets/tray/tray.go`: `Linux` holds the five PNGs, smallest first.
- Modify: `internal/cli/tray.go`: `setTrayIcon` sends every size with `SetIcons`, and `notifyIcon` writes the 16 px icon.
- Modify: `go.mod` and `go.sum`: the `replace` line names `github.com/lioneil/systray v1.12.3-diskette.4`.
- Modify: `docs/wiki/brand.md` and `docs/wiki/tray.md`: how the icons are made, and the fork's fixes.
- Delete: `assets/tray/tray.svg`, which `source/mark-16.svg` replaces, and `assets/tray/source/tray-22.svg`, which nothing uses.
- Fork `github.com/lioneil/systray`, modify: `systray_unix.go` adds `SetIcons`, which sends one `IconPixmap` pixmap per image, and converts pixels without premultiplication; `systray_darwin.go` and `systray_windows.go` add `SetIcons`, which sets the first image.
- Checks that apply: Shared defaults, `tray.Linux` changed type and its two callers, `setTrayIcon` and `notifyIcon`, are updated, and no test or other package reads it. Tests: none, as Testing effort allows. Layers: the CLI's tray only.

- Fork, `github.com/lioneil/systray`, file `systray_unix.go`: `SetIcon` sets `IconPixmap` to `[]PX{convertToPixels(iconBytes)}`, one pixmap, and `createPropSpec` builds the first `IconPixmap` the same way from `instance.iconData`. Each of the fork's fix branches holds one commit on `v1.12.2` (`fix-windows-small-icon`, `fix-macos-accessory-policy`, `fix-menu-only-activation`) and is merged into the branch `diskette`, whose tag `v1.12.3-diskette.2` is the version `go.mod` names.
- GNOME's extension, `/usr/share/gnome-shell/extensions/ubuntu-appindicators@ubuntu.com/pixmapsUtils.js`, `getBestPixmap`: sorts the pixmaps by area and takes the smallest at least as large as the icon size times the scaling, or the largest when none is. With one 22 px pixmap a 16 px panel gets the 22 px one, scaled.
- `assets/tray/tray.go`: `var Linux []byte`, `//go:embed tray-22.png`.
- `internal/cli/tray.go`, function `setTrayIcon` (the `default` case of the `runtime.GOOS` switch): `systray.SetIcon(tray.Linux)`. Function `notifyIcon` writes `tray.Linux` to `notify-icon.png` in the user's cache folder.
- `assets/app/diskette.svg`: the light mark over the cream disk polygon `10,8 117,8 153,46 157,148 150,155 10,153 7,150`, the app icon. The new tray icon is this file with the seven band rectangles replaced by one white rectangle and the outline stroked heavier per size.
- `assets/tray/source/tray-*.svg`: the pixel masters; `favicon.svg`, `favicon.ico`, the macOS templates and the Windows icons are made from them, so they stay.
- Layers: the CLI's tray only. The server, the API, the MCP tools and the web board do not show the tray icon.
- Tests: none, by the project's Testing effort; the change is a picture and a D-Bus property, checked in the real panel.

## Root cause

The fork's `SetIcon` on Linux sends a single pixmap:

```
props.SetMust("org.kde.StatusNotifierItem", "IconPixmap",
    []PX{convertToPixels(iconBytes)})
```

A StatusNotifierItem host reports no size to the item, so the item cannot pick the size; the protocol has the item send several pixmaps and the host pick one. GNOME's `getBestPixmap` then has only the 22 px image for a 16 px panel and scales it, smearing every 1 px line. DEV-0230's spec recorded this on 2026-12-16 as a known gap: "Sending every size in `IconPixmap`, for the host to pick, would be a third change to the fork."

Classification: route (b). DEV-0230's AC-17 says the tray draws `tray-22.png` on Linux, and DEV-0204's AC-1 and AC-4 describe the Linux icons as pixel drawings in cream. Both specs are amended before the fix.

## Fix

### Task 1: Send every size in the fork

- Clone `github.com/lioneil/systray`, branch `fix-linux-icon-sizes` from `v1.12.2`.
- `systray_unix.go`: add `func SetIcons(icons ...[]byte)`, documented as "SetIcons sets the systray icon from several images of the same icon at different sizes. A Linux tray host picks the size its panel shows." It stores the images and sets `IconPixmap` to one `PX` per image that decodes, then emits `NewIcon` as `SetIcon` does. `SetIcon(b)` becomes `SetIcons(b)`. `createPropSpec` builds `IconPixmap` from the stored images. An image that fails to decode is left out, as `convertToPixels` logs it today.
- `systray_darwin.go` and `systray_windows.go`: add `SetIcons`, which calls `SetIcon` with the first image, documented as "SetIcons sets the icon from the first image, since macOS and Windows take one." The Linux comment adds "With no image it clears the icon." A later commit, `docs: name SetIcons in its doc comments`, starts each comment with the name and moves the darwin `SetIcons` beside `SetIcon`, merged with `chore: merge the SetIcons doc comment fix`; `go.mod` stays on `v1.12.3-diskette.4`.
- Commit `fix: send every icon size to the Linux tray host`, merge into `diskette` with `merge: the icon sizes fix for Linux`, tag `v1.12.3-diskette.3`, push the branch, `diskette` and the tag.
- Found while building: `argbForImage` in `systray_unix.go` took the low byte of each 16-bit premultiplied value `RGBA()` returns, so 49 of the 97 partly transparent pixels of the 16 px icon reached the panel as colored noise; the old pixel art had no partly transparent pixel. Branch `fix-nonpremultiplied-icon` on `v1.12.2` converts each pixel with `color.NRGBAModel`: commit `fix: send non-premultiplied pixels to the Linux tray host`, merged into `diskette` with `merge: the non-premultiplied icon fix for Linux`, tag `v1.12.3-diskette.4`, pushed.

### Task 2: Draw the Linux icons from the mark

- `assets/tray/source/mark-16.svg`, `mark-22.svg`, `mark-24.svg`, `mark-32.svg`, `mark-48.svg`: `assets/app/diskette.svg` with the seven band rectangles replaced by one rectangle at `x="30.287" y="81.761" width="103.829" height="76.866"` filled `#ffffff`, the outline paths filled ink `#020202` with a stroke of the same color, `stroke-linejoin="round"`, of width `0.5 * 164 / (size - 2 * margin)` units. A nested `svg` viewport at the margin, 1 px, or 2 px from 32 px, holds the drawing and clips it to its box, so the margin is fully transparent. The masters hold no cream polygon.
- `assets/tray/source/template-16.svg`, `template-32.svg`: the same label and outline in black `#000000`, the masters of `trayTemplate.png` and `trayTemplate@2x.png`.
- Render each at its size in headless Chrome through a canvas, as the mockup does (`mockup/index.html`, relative to the ticket's folder), to `assets/tray/tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png` and `tray-48.png`. Keep the render page as `assets/tray/source/render.html`: it computes the cream fill as the mockup's `inside()` does, a flood fill from the border with the bridge `M16.5,4.5L7,10` at stroke width 6, the reached area grown 12 px at 656 px, draws it tinted `#f2e9cf` into the master's box, then the master over it. It renders the two templates without a fill. `tray.svg` becomes `mark-16.svg`, and `source/tray-22.svg` goes, since nothing uses it.
- Compare each PNG, zoomed, with the mockup's picks (Colors black outline on cream, Label white, Stroke weight half a pixel heavier, Extra rim none). The outline reads about 1 px at 16 px, the fill is cream under the outline. The cream shows in the gap where the hand-drawn outline is open at the top left corner, as in the mockup.

### Task 3: Hand the panel every size

- `assets/tray/tray.go`: `Linux` becomes `[][]byte`, the 16, 22, 24, 32 and 48 px PNGs, smallest first, documented as "Linux holds the icon of a Linux panel at 16, 22, 24, 32 and 48 px, smallest first; the panel picks the size it shows."
- `internal/cli/tray.go`: `systray.SetIcons(tray.Linux...)` in place of `systray.SetIcon(tray.Linux)`; `notifyIcon` writes `tray.Linux[0]`, the 16 px icon, the size GNOME draws in a notification's header.
- GNOME 46 draws the header icon at 16 px at the default font size, so the 16 px drawing is the sharp one.
- `go.mod`: `replace fyne.io/systray => github.com/lioneil/systray v1.12.3-diskette.4`, then `go mod tidy`.

### Task 4: Docs and specs

- `docs/wiki/brand.md`: the Tray icons section says the Linux icons are the mark with a cream fill, a black outline and a white label, rendered per size from `assets/tray/source/mark-*.svg` with `render.html`, which also says how the fill and the templates are made, with the one render command; the pixel masters stay the source of the favicon, the macOS templates and the Windows icons. "Where the files are" names both.
- `docs/wiki/tray.md`, "The fork": five fixes, the branches `fix-menu-only-activation`, `fix-linux-icon-sizes` and `fix-nonpremultiplied-icon` beside the first two, and the tag `v1.12.3-diskette.4` in the `replace` line (the page still named `diskette.1`).
- Done with this plan: DEV-0230's spec AC-17 and DEV-0204's spec AC-1 and AC-4 are amended for the Linux icons, each with an Amendments entry `bug DEV-0259`.

## Verification

- `go build ./...`, `go vet ./...`, `gofmt -l`, and `go test ./...` after the user's sign-off.
- Reproduced: the user's panel screenshot of 2026-12-19 shows the smear (see Steps to reproduce).
- Re-tested: with the branch's binary, a scratch tray in the user's 16 px panel; a screenshot of the top bar shows the new icon's pixels equal to `tray-16.png` over `#131313`, with no scaling, and `busctl --user get-property` of the item's `IconPixmap` lists 16, 22, 24, 32 and 48 px.
- A notification from the scratch tray shows the 16 px icon in its header, in gray (GNOME 46 draws a notification's app icon in grayscale). `dbus-monitor` shows the `Notify` call's `app_icon` is the file `notify-icon.png`, byte for byte `tray-16.png`.
- No practical test: the symptom is a picture drawn by the panel.
- Evidence, 2026-12-19, with the final build installed: the item's `IconPixmap` lists 16, 22, 24, 32 and 48 px; the panel's icon matches `tray-16.png` over `#131313` within 1 per channel; the five Linux PNGs match the mockup's `trayIcon` output with a largest channel difference of 0; every margin pixel of the PNGs and templates is transparent; the notification header showed a gray floppy, and its `app_icon` file is byte for byte `tray-16.png`.

## User Testing Guide

*Unrehearsed: the user opted out in this session.*
*Needs you: nothing.*

### Setup

Already run on 2026-12-19: `/tmp/dev0259/diskette` is built from the branch, and Gone is listed as not running.

1. Build the branch's binary to a scratch folder and make a folder the scratch tray offers to start:

   ```
   mkdir -p /tmp/dev0259/gone
   go build -o /tmp/dev0259/diskette ./cmd/diskette
   cd /tmp/dev0259/gone
   /tmp/dev0259/diskette init --key GO --name Gone
   XDG_CONFIG_HOME=/tmp/dev0259/config /tmp/dev0259/diskette up --no-tray
   XDG_CONFIG_HOME=/tmp/dev0259/config /tmp/dev0259/diskette down
   ```

### Walkthrough

1. Start the scratch tray in the foreground, in a terminal of its own:

   ```
   XDG_CONFIG_HOME=/tmp/dev0259/config /tmp/dev0259/diskette tray
   ```

2. Expect a second Diskette icon in the top bar: the hand-drawn floppy, cream with a black outline and a white label, sharp at the panel's size. In a second terminal, remove the project's configuration, so the tray cannot find it:

   ```
   rm /tmp/dev0259/gone/.diskette/config.yml
   ```

3. Open the new icon's menu, choose Gone, then Start. Expect the notification `Could not start Gone`, with the text `The Diskette project is not found.` and a gray floppy in its header next to the name Diskette. GNOME 46 draws a notification's app icon in grayscale.
4. Stop the tray with Ctrl+C in its terminal.

### Cleanup

1. Remove the scratch folder:

   ```
   rm -rf /tmp/dev0259
   ```
