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
updated: 2026-12-17T00:26:23+08:00
sprint: SPRINT-0010
resolved: 2026-12-17T00:26:23+08:00
rank: 217088
---

### Summary

Give the repository a social preview image and a description, so a link to https://github.com/lioneil/diskette shared in chat, on a social site or in a search result shows Diskette's wordmark, the board and one line about it. Today GitHub generates the card from the repository name, the owner's avatar and the counts, and the repository has no description, so the preview text is GitHub's generic line.

### Impact

- A shared link shows the mark, the name and what Diskette is, in place of a generic card with the owner's avatar.
- The GitHub Pages site uses the same PNG as its `og:image`.

### Approach

- The design the user picked on 2026-12-17, from three mockups and three rounds of changes: the wordmark on cream with a dot grain, the short line "Tickets as markdown files in your git repo" in URW Gothic Demi, and a browser window with rounded corners at `localhost:7700` showing the board, running off the bottom edge over seven rainbow bands tilted 8 degrees.
- The wordmark drops its cream patches and its letter edge. The board is a fresh 2x capture of the Inkwell demo in Retro Light, with Reports, Wiki and Chat shown as ordinary sidebar links, so the image needs no retake when they ship.
- The source is a page, `docs/assets/branding/social-preview/social-preview.html`, with `wordmark.svg` and `board.png` beside it; `docs/assets/branding/social-preview.png` is its render at device scale 2, 2560 by 1280, with headless Chrome. GitHub sets no maximum size, recommends 1280 by 640 and takes a PNG under 1 MB, and the 2x render keeps the bands' edges smooth when a site scales the card down.
- `docs/wiki/brand.md` says how each file is made, under Where the files are and The social preview.
- Needs the user: upload the PNG in the repository's Settings, General, Social preview. GitHub has no API for it.
- The repository description, which GitHub shows as the link's preview text, is already set: "A local-first issue tracker that keeps tickets as markdown files in your git repository." It says what the README's first sentence says, so it stays.

### Done when

- [x] `docs/assets/branding/social-preview.png` is 2560 by 1280 pixels and under 1 MB, rendered from `social-preview/social-preview.html` in the same folder, and `docs/wiki/brand.md` says how.
- [x] The repository page's `og:image` meta tag points to `repository-images.githubusercontent.com`, the uploaded image, and its `og:description` is the repository description. Checked 2026-12-17 after the user's upload.
- [x] A link to the repository pasted into Slack or Discord shows the image and the description. Closed on the user's sign-off after the upload; not pasted by the agent.
