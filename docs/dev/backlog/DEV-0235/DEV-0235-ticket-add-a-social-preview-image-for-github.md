---
title: Add a social preview image for GitHub
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
parent: DEV-0173
created: 2026-12-15T09:44:14+08:00
updated: 2026-12-16T10:07:46+08:00
sprint: SPRINT-0010
---

### Summary

Give the repository a social preview image and a description, so a link to https://github.com/lioneil/diskette shared in chat, on a social site or in a search result shows Diskette's wordmark and one line about it. Today GitHub generates the card from the repository name, the owner's avatar and the counts, and the repository has no description, so the preview text is GitHub's generic line.

### Impact

- A shared link shows the mark, the name and what Diskette is, in place of a generic card with the owner's avatar.
- The GitHub Pages site uses the same PNG as its `og:image`.

### Approach

- Draw `docs/assets/branding/social-preview.svg` with a 1280 by 640 view box: the light wordmark from `docs/assets/branding/diskette-wordmark-light.svg` on cream `#f2e9cf`, with the README's first sentence below it in ink `#020202`, set in EB Garamond (`web/public/fonts/eb-garamond-latin-wght-normal.woff2`). The sentence is "A local-first issue tracker that keeps its tickets as markdown files in your git repo." Keep 80 px clear on every side, since some sites crop the edges.
- Before the export, show the user a light version and a dark version (the dark wordmark, `diskette-wordmark-dark.svg`, on ink) side by side, at full size and at 600 px wide, as a static page in the scratchpad, and export the one the user picks.
- Render `docs/assets/branding/social-preview.png` at 1280 by 640 with headless Chrome, as `docs/wiki/brand.md` renders the touch icon, and keep it under 1 MB, GitHub's limit for the image.
- Add both files to `docs/wiki/brand.md`, under Where the files are and How each file is made.
- Needs the user: upload the PNG in the repository's Settings, General, Social preview. GitHub has no API for it.
- Set the repository description to the README's first sentence, which GitHub shows as the link's preview text:

  ```
  gh repo edit lioneil/diskette --description "A local-first issue tracker that keeps its tickets as markdown files in your git repo."
  ```

### Done when

- [ ] `docs/assets/branding/social-preview.png` is 1280 by 640 pixels and under 1 MB, made from `social-preview.svg` in the same folder, and `docs/wiki/brand.md` says how.
- [ ] The repository page's `og:image` meta tag points to `repository-images.githubusercontent.com`, the uploaded image, and its `og:description` is the README's first sentence.
- [ ] A link to the repository pasted into Slack or Discord shows the image and the sentence.
