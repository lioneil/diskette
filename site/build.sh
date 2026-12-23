#!/bin/sh
# Puts the project site together in a folder: the page from site/, and the tokens, font, icons and images it shares with
# the web board and the docs, which have one copy in the repository.
#
#   sh site/build.sh <target-folder>
set -eu

out="${1:?usage: sh site/build.sh <target-folder>}"
root="$(cd "$(dirname "$0")/.." && pwd)"

mkdir -p "$out/css" "$out/fonts" "$out/img" "$out/licenses"
cp "$root/site/index.html" "$root/site/site.js" "$out/"
cp "$root/web/public/favicon.ico" "$root/web/public/apple-touch-icon.png" "$out/"
cp "$root/site/site.css" "$root/web/src/styles/imago-tokens.css" "$root/web/src/styles/retro-tokens.css" "$out/css/"
cp "$root/web/public/fonts/eb-garamond-latin-wght-normal.woff2" "$root/site/eb-garamond-latin-wght-italic.woff2" "$out/fonts/"
cp "$root/site/eb-garamond-license.txt" "$out/licenses/eb-garamond.txt"
cp "$root/web/src/components/icons/LICENSE" "$out/licenses/lucide.txt"
cp "$root/docs/assets/branding/diskette-wordmark-light.svg" "$root/docs/assets/branding/diskette-wordmark-dark.svg" \
  "$root/docs/assets/branding/social-preview.png" "$out/img/"
for shot in board board-dark board-retro-light board-retro-dark; do
  cp "$root/docs/assets/img/screenshots/$shot.png" "$out/img/"
done
