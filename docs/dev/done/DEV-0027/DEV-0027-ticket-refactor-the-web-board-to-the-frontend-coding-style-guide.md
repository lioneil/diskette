---
title: Refactor the web board to the frontend coding style guide
type: task
priority: High
assignee: lioneil
reporter: lioneil
created: 2026-10-29T10:13:45+08:00
updated: 2026-10-29T13:51:59+08:00
resolved: 2026-10-29T13:51:59+08:00
rank: 137216
---

Write a Frontend Coding Style Guide that extends the Vue style guide, enforce it with ESLint, Prettier, Stylelint and cspell, refactor `web/` until it passes with the board unchanged, and publish the guide as the wiki of the private `codrasil/coding` repository so other projects can adopt it.

**Done when:** the Acceptance Criteria in [the spec](DEV-0027-spec-refactor-the-web-board-to-the-frontend-coding-style-guide.md) are met: the wiki draft is complete, `npm run lint` and `npm run build` pass on the refactored board, the board behaves as before, and the wiki is published once the owner confirms.
