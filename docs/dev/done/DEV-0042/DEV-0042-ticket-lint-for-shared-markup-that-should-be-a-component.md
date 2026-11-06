---
title: Lint for shared markup that should be a component
type: task
priority: High
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0001
created: 2026-10-31T00:58:24+08:00
updated: 2026-10-31T02:04:44+08:00
resolved: 2026-10-31T02:02:10+08:00
rank: 120832
---

The offline banner and the board's load error both wrote `class="callout … dk-banner"` by hand, and `web/src/styles/app.css` styled that shared look under a `/* Global: … share this look */` comment. Nothing flagged it until a review asked for a `Banner` component. Two checks in `npm --prefix web run lint:rules` catch the pattern next time:

1. **One template per `dk-*` class:** collect the `dk-*` classes from every `.vue` template under `web/src`, and fail when a class appears in the templates of two or more components, with a message saying the shared markup should become a component.
2. **No component classes in `app.css`:** fail when a selector in `web/src/styles/app.css` names a `dk-*` class that a `.vue` template renders. Global blocks keep their legitimate uses: `@font-face`, document elements, a class set on `<body>` at runtime, shared keyframes and HTML inserted at runtime. The reduced-motion block at the end of the file names component classes on purpose, so it is exempt, either through its `Global:` comment or a short allowlist.

Today five `dk-*` classes appear in more than one template. The decision for each:

- `dk-fi`, the six illustrations: allowlisted. It names a family of glyphs that their parent, `Sidebar.vue`, styles, like Gesso's `.i`.
- `dk-md` and `dk-empty`, the empty notes in `DocSection.vue` and `BodyEditor.vue`: a new `components/document/MarkdownWindow.vue` with a default slot renders the note and holds its typography, dim colour and inline code style. `Markdown.vue` keeps `dk-md` for itself.
- `dk-dialog`, in `ConfirmDialog.vue`, `NewTicketModal.vue` and `AddDocumentModal.vue`: `Modal.vue` holds the phone bottom sheet as its default and gets a `narrow` prop for the 440 px width. The three dialogs drop `dk-dialog` and their copies of the CSS. Settings and Shortcuts drop their identical copies too, and the command palette opts out of the sheet.
- `dk-sq`, in `DropMenu.vue` and `TicketMeta.vue`: a new `PriorityMark.vue` renders the priority square. Its class is spelled out in full (`dk-priority-mark`), because abbreviated class names are hard to read.

The first run of the checks found five more, decided the same way:

- `dk-doc-body`, the loading skeleton in `DocSection.vue` and `ItemDetail.vue`: a new `SkeletonLines.vue` draws the lines from a list of widths, with an optional taller title line.
- `dk-none` and `dk-add-row`, the empty line and the Add button row in the drawer's Links and Documents sections: new `SectionEmpty.vue` and `SectionAddRow.vue`.
- `dk-cli-hint`, in `ItemDetail.vue` and `TicketComments.vue`: a new `CliHint.vue` holds the icon, margin and code style.
- `dk-drawer`, styled in `app.css` to drop the dividers between drawer sections and document accordions: the rule moves into `ItemDetail.vue`.

Each check follows the existing rules in `web/eslint/rules/`: a rule file and a `node --test` file with passing and failing fixtures.

**Done when:** `npm --prefix web run lint:rules` runs both checks with fixtures, each of the five classes above is either a component or allowlisted with a reason, the checks pass, and reintroducing a hand-written `dk-banner` div in a second component, or a `.dk-banner` rule in `app.css`, makes `npm --prefix web run lint` fail with a message that names the class and the files.
