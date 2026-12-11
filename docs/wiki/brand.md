# Brand files

Diskette's mark is a hand-drawn floppy disk with a seven-band rainbow label; the wordmark sets it beside the word diskette on cream patches. The art arrived as SVG from outside the repository (DEV-0203), and every other brand file is made from it by text edits and one-off renders.

## Where the files are

- `docs/assets/branding/source/`: the originals, byte for byte as delivered: `logo.alt.svg` (the plain mark), `logo.svg` (the mark on a tilted patch, unused so far) and `wordmark.svg`.
- `docs/assets/branding/`: `diskette-mark-light.svg`, `diskette-mark-dark.svg`, `diskette-wordmark-light.svg` and `diskette-wordmark-dark.svg`, for a light or a dark background.
- `web/public/`: `favicon.svg`, `favicon.ico` and `apple-touch-icon.png`, linked from `web/index.html`.
- `web/src/components/illustrations/IllustrationDiskette.vue`: the mark in the app bar, shown by `Brand.vue`.

## Colors

The outline is ink `#020202` on a light background and cream `#f2e9cf`, the patch color, on a dark one. The bands keep their seven colors in every version: `#4c994f`, `#87bc46`, `#f9c327`, `#e07b29`, `#c5424d`, `#824983`, `#705393`, top to bottom. On the board they are the tokens `--brand-ink` (ink or cream with the theme, also set in the retro blocks because the system dark block matches a Retro Light page) and `--brand-band-1` to `--brand-band-7`, in `web/src/styles/imago-tokens.css`.

## How each file is made

- **Clean-up, every SVG.** Drop the XML declaration, the DOCTYPE, the editor's `serif` namespace, `xmlns:xlink` and `xml:space`; replace `width="100%" height="100%"` with the view box's size; drop the `_clip1` clip path, whose rectangle clips nothing; give the three outline paths an explicit fill.
- **Dark mark.** The light mark with the outline fill set to cream.
- **Letter edge, both wordmarks.** The letters are a clip path over the bands. The clip path's outline is drawn again with `fill: none`, an ink stroke of 5 and round joins, inside the letters' transform group and before the clipped bands, so only the stroke's outer half shows. The clip path's id is `wordmark-letters`.
- **Dark wordmark.** The light wordmark with a cream edge under the ink: the three disk outline paths again, cream filled with an 8 unit cream stroke, placed before the band group so the bands cover it inside the label window; and the letters' outline again with a cream stroke of 9 before the letter edge.
- **Heavier line at small sizes.** At 32 px and below the drawn line is under 1 px, so `favicon.svg`, the 16 and 32 px ICO frames and the app bar mark add a stroke of 5 units in the outline color. The brand SVGs, the 48 px frame and the touch icon keep the line as drawn.
- **`favicon.svg`.** The light mark with the heavier line; the outline paths take a class whose fill and stroke a `<style>` block sets to ink, and to cream under `@media (prefers-color-scheme: dark)`.
- **`favicon.ico`.** One drawing for both tab strips: the mark over a cream disk body, the polygon `10,8 117,8 153,46 157,148 150,155 10,153 7,150` in the mark's 164 unit view box.
- **`apple-touch-icon.png`.** A 180 px cream square with the mark as drawn at 74% of its width, centered, and no transparency, because iOS fills transparent pixels with black.

## Rendering the ICO and the touch icon

Each frame is an HTML page holding one inline SVG at its pixel size, rendered at 1x with headless Chrome and cropped with ImageMagick:

```
google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=200,200 --screenshot=shot-16.png file:///path/to/frame-16.html
convert shot-16.png -crop 16x16+0+0 +repage frame-16.png
```

Pack the three frames, and flatten the touch icon onto cream:

```
convert frame-16.png frame-32.png frame-48.png web/public/favicon.ico
convert shot-180.png -crop 180x180+0+0 +repage -background "#f2e9cf" -alpha remove -alpha off web/public/apple-touch-icon.png
```

Check the result:

```
identify web/public/favicon.ico
identify -format "%wx%h %[channels]\n" web/public/apple-touch-icon.png
```

The ICO lists `16x16`, `32x32` and `48x48`, and the PNG `180x180 srgb` with no alpha.
