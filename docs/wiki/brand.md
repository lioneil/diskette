# Brand files

Diskette's mark is a hand-drawn floppy disk with a seven-band rainbow label; the wordmark sets it beside the word diskette on cream patches. The art arrived as SVG from outside the repository (DEV-0203), and every other brand file is made from it by text edits and one-off renders.

## Where the files are

- `docs/assets/branding/source/`: the originals, byte for byte as delivered: `logo.alt.svg` (the plain mark), `logo.svg` (the mark on a tilted patch, unused so far) and `wordmark.svg`.
- `docs/assets/branding/`: `diskette-mark-light.svg`, `diskette-mark-dark.svg`, `diskette-wordmark-light.svg` and `diskette-wordmark-dark.svg`, for a light or a dark background.
- `web/public/`: `favicon.ico` and `apple-touch-icon.png`, linked from `web/index.html`.
- `assets/tray/`: the tray icons, and `source/` with the pixel master of each size and `mark-16.svg` to `mark-48.svg`, the hand-drawn mark drawn for each Linux size, `template-16.svg` and `template-32.svg`, the macOS templates, and `render.html`, the page that renders them.
- `assets/app/`: the app icons, `diskette.svg` and its PNG renders.
- `web/public/brand/`: copies of the two wordmarks for the About modal. The token `--brand-combomark` in `web/src/styles/imago-tokens.css` and `retro-tokens.css` picks the light or the dark one by theme.
- `docs/assets/branding/social-preview.png`: the repository's social preview, the card a shared link to it shows, uploaded in the repository's Settings, General, Social preview. Its source is `docs/assets/branding/social-preview/`: `social-preview.html`, the page it is rendered from, `wordmark.svg` and `board.png`.

## Colors

The outline is ink `#020202` on a light background and cream `#f2e9cf`, the patch color, on a dark one. The bands keep their seven colors in every version: `#4c994f`, `#87bc46`, `#f9c327`, `#e07b29`, `#c5424d`, `#824983`, `#705393`, top to bottom. On the board they are the tokens `--brand-ink` (ink or cream with the theme, also set in the retro blocks because the system dark block matches a Retro Light page) and `--brand-band-1` to `--brand-band-7`, in `web/src/styles/imago-tokens.css`.

## How each file is made

- **Clean-up, every SVG.** Drop the XML declaration, the DOCTYPE, the editor's `serif` namespace, `xmlns:xlink` and `xml:space`; replace `width="100%" height="100%"` with the view box's size; drop the `_clip1` clip path, whose rectangle clips nothing; give the three outline paths an explicit fill.
- **Dark mark.** The light mark with the outline fill set to cream.
- **Letters, both wordmarks.** The letters are a clip path over the bands, with no outline, as in the original. The clip path's id is `wordmark-letters`.
- **Dark wordmark.** The light wordmark with a cream edge under the ink: the three disk outline paths again, cream filled with an 8 unit cream stroke, placed before the band group so the bands cover it inside the label window.
- **`favicon.ico`.** The Linux tray icon: `assets/tray/tray-16.png`, `tray-32.png` and `tray-48.png` packed as they are, so the tab shows the drawing made for its size. It is the only icon of the tab: an SVG would draw one master at every size, and no SVG draws the tray's cream fill, which `render.html` makes by a flood fill. The cream fill keeps it visible on a dark tab strip and the ink outline on a light one.
- **`apple-touch-icon.png`.** A 180 px cream square with the mark as drawn at 74% of its width, centered, and no transparency, because iOS fills transparent pixels with black.

## The social preview

The card is a 1280 by 640 page, `docs/assets/branding/social-preview/social-preview.html`: the wordmark on cream with a dot grain, the line "Tickets as markdown files in your git repo" in URW Gothic Demi, and a browser window at `localhost:7700` showing the board, running off the bottom edge over seven rainbow bands tilted 8 degrees. The bands are SVG rectangles, since a rotated CSS gradient leaves stepped edges.

- **`wordmark.svg`.** The light wordmark without its five cream patches, which clash with the grain, and with an unused outline path of the letters, hidden with `display: none`. A cream polygon, `46,36 134,33 172,66 180,92 180,184 170,190 46,191 42,178`, fills the disk inside its outline, so the grain does not show through it.
- **`board.png`.** The Board of the Inkwell demo project in Retro Light, 1440 by 900 CSS px at device scale 2, with the Backlog lane collapsed, and Reports, Wiki and Chat shown as ordinary sidebar links in place of the Coming Soon group. `docs/dev/done/DEV-0241/inkwell-seed.sh` builds the project, and `docs/dev/done/DEV-0235/capture.mjs` takes the picture over the DevTools protocol, setting localStorage before the page loads and editing the sidebar before the capture.
- **The tagline's font.** URW Gothic is in the `fonts-urw-base35` package on Debian and Ubuntu; the page names it with `local()`, and Arial Black is the fallback.

Render the card at device scale 2, so it is 2560 by 1280 and stays sharp when a site scales it down:

```
google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --allow-file-access-from-files --window-size=1280,640 --screenshot=docs/assets/branding/social-preview.png file:///path/to/docs/assets/branding/social-preview/social-preview.html
```

GitHub asks for at least 640 by 320, recommends 1280 by 640, and takes a PNG under 1 MB. Check the result:

```
identify -format "%wx%h %b\n" docs/assets/branding/social-preview.png
```

It prints `2560x1280` and a size under 1 MB.

## Rendering the ICO and the touch icon

Each frame is an HTML page holding one inline SVG at its pixel size, rendered at 1x with headless Chrome and cropped with ImageMagick:

```
google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=200,200 --screenshot=shot-16.png file:///path/to/frame-16.html
convert shot-16.png -crop 16x16+0+0 +repage frame-16.png
```

Flatten the touch icon onto cream, and pack the favicon from the Linux tray icons that the Tray icons section renders:

```
convert assets/tray/tray-16.png assets/tray/tray-32.png assets/tray/tray-48.png web/public/favicon.ico
convert shot-180.png -crop 180x180+0+0 +repage -background "#f2e9cf" -alpha remove -alpha off web/public/apple-touch-icon.png
```

Check the result:

```
identify web/public/favicon.ico
identify -format "%wx%h %[channels]\n" web/public/apple-touch-icon.png
```

The ICO lists `16x16`, `32x32` and `48x48`, and the PNG `180x180 srgb` with no alpha.

## Tray icons

The Linux tray icon, the notification icon and the favicon are the hand-drawn mark with a cream fill, a black outline `#020202` and a white label in place of the seven bands, drawn at 16, 22, 24, 32 and 48 px. The macOS templates are the mark as a solid disk in black `#000000`, at 16 and 32 px, with the shutter's outline, its slot and the label cut out as transparent holes. Every pixel of a template is black and only its alpha varies, so macOS tints it for the menu bar.

`assets/tray/source/mark-16.svg`, `mark-22.svg`, `mark-24.svg`, `mark-32.svg` and `mark-48.svg` are the label and the outline of `assets/app/diskette.svg`, without its cream polygon. Each of these masters is one SVG with a nested viewport at the margin: 1 px, or 2 px from 32 px. The nested viewport clips the drawing to its box, so the margin is fully transparent. The label is one white rectangle in place of the bands. The outline is stroked half a pixel heavier than the mark as drawn, so it reads about 1 px: the stroke is `0.5 * 164 / (size - 2 * margin)` units of the 164 unit view box.

`template-16.svg` and `template-32.svg` are one drawing in a 32 unit view box. The body is the outer edge of the mark's outline, filled, in the same nested viewport with a 2 unit margin. The holes are drawn on even coordinates, so their edges are on whole pixels at both sizes: the shutter's two lines are 2 units wide and run through the top edge, the slot is 2 units inside the left one, and the label ends 2 units above the bottom edge. A change edits both files.

The cream fill is made by `assets/tray/source/render.html`, in headless Chrome. It floods the area outside the outline from the border, with a bridge, the line `M16.5,4.5L7,10` at stroke width 6, closing the hand-drawn outline where it is open at the top left corner. It grows the reached area by 3 units, 12 px at the 656 px mask, so the fill ends under the middle of the stroke, and draws the mask in `#f2e9cf` into the master's box, then draws the master over it. The cream shows in the gap at the top left corner, where the outline is open. Run the command from `assets/tray/source`. It renders the five Linux PNGs and the two templates into `assets/tray`, and stops with a message when a master does not load:

```
google-chrome --headless=new --allow-file-access-from-files --virtual-time-budget=5000 --dump-dom "file://$PWD/render.html" | python3 -c "import re,sys,base64;h=sys.stdin.read();e=re.findall(r'<pre id=.error.>([^<]*)',h);e and sys.exit(e[0]);[open('../'+n,'wb').write(base64.b64decode(d)) for n,d in re.findall(r'<pre id=.([^\x22]+).>data:image/png;base64,([^<]+)</pre>',h)]"
```

The pixel masters below stay the source of the Windows icons.

The pixel floppy is the floppy disk in one color, with a striped label. Each size is drawn by hand on the pixel grid as one SVG path with `fill-rule="evenodd"` and `shape-rendering="crispEdges"`, with whole-number coordinates and no curves: the body from a 1 or 2 px margin, its top right corner cut in one pixel steps, the shutter hole at the top left of center with the slot a solid bar on its left, and the label window in the lower half with 1 px stripes inset 1 px from its sides, 2 px at 32 px. The stripe count grows with the size: 2 at 16 px, 3 at 20 and 24 px, 5 at 32 px and 7 at 48 px.

The masters are `assets/tray/source/tray-16.svg`, `tray-20.svg`, `tray-24.svg`, `tray-32.svg` and `tray-48.svg`, drawn in black. The Windows icons are rendered from them, so a change edits the drawing and never a PNG.

| File | Sizes | Color |
|---|---|---|
| `trayTemplate.png`, `trayTemplate@2x.png` | 16, 32 | the mark as a solid disk with its details cut out, black `#000000` with alpha |
| `tray-light.ico` | 16, 20, 24, 32 | ink `#020202` |
| `tray-dark.ico` | 16, 20, 24, 32 | cream `#f2e9cf` |
| `tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png`, `tray-48.png` | 16, 22, 24, 32, 48 | the mark: cream fill, ink outline, white label |

Render a pixel master as the touch icon is rendered, with the master's fill set to the color the file takes, then crop. Snap every pixel to fully opaque or fully transparent, so no gray edge remains. The snap is for the pixel masters only; the mark's PNGs keep their soft edges:

```
google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=200,200 --screenshot=shot-16.png file:///path/to/frame-16.html
convert shot-16.png -crop 16x16+0+0 +repage -channel A -threshold 50% +channel -background black -alpha background frame-16.png
```

Pack the ICO frames:

```
convert frame-16.png frame-20.png frame-24.png frame-32.png tray-dark.ico
```

Check the result:

```
identify assets/tray/*.png assets/tray/*.ico
```

The list is:

```
assets/tray/tray-16.png PNG 16x16
assets/tray/tray-22.png PNG 22x22
assets/tray/tray-24.png PNG 24x24
assets/tray/tray-32.png PNG 32x32
assets/tray/tray-48.png PNG 48x48
assets/tray/trayTemplate@2x.png PNG 32x32
assets/tray/trayTemplate.png PNG 16x16
assets/tray/tray-dark.ico[0] ICO 16x16
assets/tray/tray-dark.ico[1] ICO 20x20
assets/tray/tray-dark.ico[2] ICO 24x24
assets/tray/tray-dark.ico[3] ICO 32x32
assets/tray/tray-light.ico[0] ICO 16x16
assets/tray/tray-light.ico[1] ICO 20x20
assets/tray/tray-light.ico[2] ICO 24x24
assets/tray/tray-light.ico[3] ICO 32x32
```

Each line carries more detail after the size, such as the bit depth and the byte count.

## App icons

The app icon is the light mark over a cream disk, the polygon `10,8 117,8 153,46 157,148 150,155 10,153 7,150` in the mark's 164 unit view box, with the area outside the disk transparent. The files are `assets/app/diskette.svg` and its renders `diskette-48.png`, `diskette-128.png` and `diskette-256.png`. They are rendered from the SVG as the touch icon is, with headless Chrome at 1x and a crop, and keep alpha.

Check the result:

```
identify -format "%f %wx%h %[channels]\n" assets/app/*.png
```
