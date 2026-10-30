---
title: Lint for shared markup that should be a component
type: task
priority: High
assignee: lioneil
reporter: lioneil
labels: [web]
points: 2
sprint: SPRINT-0001
created: 2026-10-31T00:58:24+08:00
updated: 2026-10-31T00:58:24+08:00
order: 1
---

The offline banner and the board's load error both wrote `class="callout … dk-banner"` by hand, and `web/src/styles/app.css` styled that shared look under a `/* Global: … share this look */` comment. Nothing flagged it until a review asked for a `Banner` component. Two checks in `npm --prefix web run lint:rules` catch the pattern next time:

1. **One template per `dk-*` class:** collect the `dk-*` classes from every `.vue` template under `web/src`, and fail when a class appears in the templates of two or more components, with a message saying the shared markup should become a component.
2. **No component classes in `app.css`:** fail when a selector in `web/src/styles/app.css` names a `dk-*` class that a `.vue` template renders. Global blocks keep their legitimate uses: `@font-face`, document elements, a class set on `<body>` at runtime, shared keyframes and HTML inserted at runtime. The reduced-motion block at the end of the file names component classes on purpose, so it is exempt, either through its `Global:` comment or a short allowlist.

Today five `dk-*` classes appear in more than one template, and each needs a decision: become a component, or join a short allowlist with a reason.

- `dk-fi`: the six illustrations. A shared glyph class like Gesso's `.i`, so probably allowlisted.
- `dk-md`: `Markdown.vue`, `DocSection.vue`, `BodyEditor.vue`.
- `dk-dialog`: `ConfirmDialog.vue`, `NewTicketModal.vue`, `AddDocumentModal.vue`.
- `dk-sq`: `DropMenu.vue`, `TicketMeta.vue`.
- `dk-empty`: `DocSection.vue`, `BodyEditor.vue`.

Each check follows the existing rules in `web/eslint/rules/`: a rule file and a `node --test` file with passing and failing fixtures.

**Done when:** `npm --prefix web run lint:rules` runs both checks with fixtures, each of the five classes above is either a component or allowlisted with a reason, the checks pass, and reintroducing a hand-written `dk-banner` div in a second component, or a `.dk-banner` rule in `app.css`, makes `npm --prefix web run lint` fail with a message that names the class and the files.
