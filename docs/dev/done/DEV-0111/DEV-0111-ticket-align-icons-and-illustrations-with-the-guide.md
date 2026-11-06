---
title: Align icons and illustrations with the guide
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T15:55:03+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0003
resolved: 2026-11-06T15:55:03+08:00
rank: 13312
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- **Illustrations** (`components/illustrations/`, 10 files, 64 `local/class-name-prefix` reports): each root `<svg>` drops `class="dk-fi"`, and each paint group drops `class="ink"` or `class="tint"` for `fill="var(--illustration-ink, currentColor)"` or `fill="var(--illustration-tint, currentColor)"`, as `docs/wiki/coding/vue/icons.md` section "Illustrations in their own folder" shows.
- **Illustration consumers**: each passes a class of its own to the illustration's root that sets its size and the two custom properties, so the `:deep(.dk-fi)`, `:deep(.ink)` and `:deep(.tint)` restyles go: `sidebar/Sidebar.vue` (`.dk-fi`, 20px, tint `--accent`, tint `currentColor` on a disabled row), `planning/PlanningMainWindow.vue` (`.dk-planning-art`, 96px, tint `--accent`, `--error` in the error state), `ticket/TicketOffline.vue` (`.dk-offline-icon`, 72px, tint `--accent` at 60%) and `feedback/ConfirmDialog.vue` (`.dk-confirm-hero`, 88px, tint `--accent`, the illustration that `useSprintActions.js` passes as `art`).
- **Icons** (`components/icons/`, 69 files, 77 `local/class-name-prefix` reports): each root `<svg>` drops `class="i"` for `width="1em"` and `height="1em"` and carries Lucide's root attributes (`fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`), which the global `.i` rule gives today. `IconRadioTower`'s `arc`, `arc-in` and `arc-out` become `icon-radio-tower-arc`, `icon-radio-tower-arc-in` and `icon-radio-tower-arc-out`, with `shells/LiveStatus.vue` (`.dk-live.pulse :deep(.arc)`) and `styles/app.css` (the reduced-motion `.dk-live.pulse .arc`) following.
- **Icon sizes**: the global `.i` and `.i.s14` to `.i.s24` rules (`styles/imago-components.css:30,31`) go. An icon then takes the font size around it, so each of the 73 icon call sites in 38 files keeps its current rendered size through `font-size` on a class of its consumer, and the `s14`, `s16`, `s20` and `s24` classes passed to icons become those classes. The 53 other `.i` selectors in `styles/imago-components.css` select the icon's `svg` and size it with `font-size` in place of `width` and `height`; `styles/app.css`'s reduced-motion `.dk-copy .i` and the 19 components that restyle `.i` follow. `svg { flex-shrink: 0; vertical-align: middle; }` joins the element resets in `styles/app.css`, since every icon and illustration needs it.
- **Icons chosen by data**: `composables/useBodyEditor.js` stores the icon component in each tool (`icon: IconBold`) in place of its string name, and `ticket/BodyEditor.vue` renders it with `<component :is>`.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

### Decisions (2026-11-06)

- The icon sweep stays in this ticket, re-estimated from 3 to 8 points, over splitting it out or spreading it across DEV-0106 to DEV-0110.
- Every icon and illustration keeps its current rendered size and color; the user checks the screens named in the testing guide in place of a scripted capture.

**Done when:** `local/class-name-prefix` reports nothing in `components/icons/` and `components/illustrations/` with suppressions ignored, no file names `dk-fi` or the `.i` class, no illustration or its consumer names `ink` or `tint` as a class, the editor's toolbar holds icon components, the entries of the files this ticket clears are out of `web/eslint-suppressions.json`, `npm run lint`, the web tests and the build pass, and the board looks and behaves as before.
