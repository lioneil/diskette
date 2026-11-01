# Keys in the ticket drawer, the Read the spec button and copy items in the ⋯ menu: Implementation Plan

**Code:** DEV-0050 · **Date:** 2026-11-01 · **Ticket:** [DEV-0050-ticket-keys-in-the-ticket-drawer-the-read-the-spec-button-and-copy.md](DEV-0050-ticket-keys-in-the-ticket-drawer-the-read-the-spec-button-and-copy.md) · **Spec:** [DEV-0050-spec-keys-in-the-ticket-drawer-the-read-the-spec-button-and-copy.md](DEV-0050-spec-keys-in-the-ticket-drawer-the-read-the-spec-button-and-copy.md)

**Estimate:** 5 points: 3 phases and 6 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** Read every keyboard shortcut from one shared table that the key handlers and the Keyboard shortcuts modal both use, add a "Read the spec" button to the ticket drawer header with Copy link and Copy file path moved into the ⋯ menu for every viewer, and add the keys that work while the ticket drawer is open.

**Design:** Approved by the user on 2026-11-01 against DEV-0049's mockup: `progress/mockup/index.html` in DEV-0049's folder, at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0049/progress/mockup/index.html` until that ticket moves to `done/`. Its `drawer-shortcuts.js` and `shortcuts.js` (key table) and `styles/shortcuts.css` are the reference for the keys, their labels and the modal. The board's shortcut rows follow the real `ShortcutsModal.vue` (Mod+P to search, Mod+, for settings), which differ from the mockup's base.

**Builds on DEV-0049**, which is merged first. From it, this plan uses: the document drawer and its rows (`DocSection.vue` as one toggle row per document with `data-doc-path`); `useDocumentDrawer`, which keeps the open document in the address (`?doc=<path>`) and returns `{ path, doc, byReader, isOpen(path), open(path), close({ returnFocus }), toggle(path, { returnFocus }), focusRow(path) }`; `useTicketPanel`, which returns that state as `documents` beside `docs` (spec first, then plan, then the others); and `useDrawerStack`, whose `cover` is true while an open document covers the ticket drawer (below 940 px and on a phone). Each task's Interfaces block restates the exact signatures it consumes.

**Architecture:** `useShortcutTable` holds every key as data; `useShortcuts` (board keys), a new `useDrawerShortcuts` (keys while the ticket drawer is open) and `ShortcutsModal.vue` read it. `useTicketActions` gains the copy items and an `open()` for the `.` key. The drawer keys reach the field chips through `TicketMeta`'s exposed `openField`, the description through `BodyEditor`'s exposed `edit`, and the ⋯ menu through `TicketMenu`'s exposed `open`.

**Tech stack:** Vue 3.5 `<script setup>`, vue-router 4, Vitest 5 (node environment, `// @vitest-environment happy-dom` per file where a DOM is needed), ESLint with the repo's local rules, Prettier, Stylelint, cspell, Go for the binary, headless Chrome through `playwright-core` for browser checks.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion or spec reference in code, comments, test names or commit messages.
- Comments in plain words, with no em dash and no en dash. Vue code uses JSDoc 3 tags: `@typedef Props` (and `Emits` where a component emits) plus `/** @type {Props} */` on `defineProps`, `@param`/`@returns` on composable functions, `@type` on refs where the type is not obvious, as in `web/src/components/shells/SprintDetails.vue` and `web/src/components/controls/Button.vue`.
- New CSS classes use whole words (`dk-document-number`, `dk-keys-group`; never abbreviations).
- Component scripts are wiring only (`local/no-littering`): imports, macros, composable calls, `computed`/`ref`/`useTemplateRef` declarations and data constants. A function in a component script may only be a one-expression argument passed straight to `computed` or a composable call; an arrow inside an object literal is refused, so pass refs or computeds there. Template event handlers are a method reference, one call or `$emit()`.
- A composable file `useX.js` exports exactly one function, `useX` (`local/composable-shape`). Files under `web/src/` stay in the allowed folders (`local/folder-structure`). A `dk-*` class is written in one component's template only (`local/no-shared-class`) and is not styled in `src/styles/app.css` outside its reduced-motion block (`local/no-global-component-class`). Templates use the controls in `components/controls/` in place of raw `button`, `input`, `select` and `textarea` elements.
- Composables are tested with Vitest in `web/tests/`. Components have no unit tests in this repo; the browser walkthroughs cover them.
- At the end of every task: `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` exits 0. Run `npm run format` first when Prettier reports the edited files.
- Browser checks by an agent use headless Chrome through `playwright-core` installed in `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw` (CommonJS scripts: `const { chromium } = require('playwright-core')`, `chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })`) against `./diskette serve --port <port>` started in the background, its PID written to a file and stopped with `kill` afterwards. The User Testing Guide for the human runs the server in the foreground and stops it with Ctrl+C.

## Code grounding

- Create: `web/src/composables/useShortcutTable.js`: every key as data, with `visibleGroups(canWrite)`, `findRow(scope, event)` and `isTyping(el)`.
- Modify: `web/src/composables/useShortcuts.js:11,33-70`: look the board keys up in the table.
- Modify: `web/src/components/shortcuts/ShortcutsModal.vue:1-45`: render the groups from the table.
- Modify: `web/src/composables/useTicketActions.js:1-40` and `web/src/components/ticket/TicketMenu.vue:1-37`: copy items for every viewer, `open()` for the key.
- Modify: `web/src/composables/useTicketPanel.js` (the `docs` computed and the returned object): return `spec`.
- Modify: `web/src/components/ticket/ItemDetail.vue`: the header's two `CopyButton`s (Copy file path, Copy link) become the Read the spec button, the ⋯ menu shows for every viewer, the template refs and the `useDrawerShortcuts` call join the script, and the Documents rows pass their number.
- Create: `web/src/composables/useDrawerShortcuts.js`: the keys while the ticket drawer is open.
- Modify: `web/src/composables/useTicketFields.js:308-316,430-457` and `web/src/components/ticket/TicketMeta.vue:37-64`: `openField(field)`, exposed.
- Modify: `web/src/composables/useBodyEditor.js:161-183,349-378` and `web/src/components/ticket/BodyEditor.vue:68-96`: `edit()`, exposed.
- Modify: `web/src/components/document/DocSection.vue`: the row's number key.
- Modify: `web/cspell.json`: allow `keyshortcuts`.
- Test: `web/tests/useShortcutTable.test.js`, `useTicketActions.test.js`, `useDrawerShortcuts.test.js`, `useTicketFieldsOpen.test.js`.

## Confidence

- Shortcut table as a composable: `local/folder-structure` (`web/eslint/rules/folder-structure.js:3`) allows only `main.js`, `App.vue`, `router.js` and `preferences.js` at the root of `src/`, and `local/composable-shape` allows one export per composable, so the table is a module constant inside `useShortcutTable.js`, returning lookups the way `useFieldMenus.js:12-59` returns its menu builders. Rejected: editing the folder rule to admit a root `shortcuts.js`, which changes the style guide for one file.
- Field keys: chips have `data-f` (`FieldChip.vue:49`), and a `click()` on a chip runs `useDropMenu.toggle` with the chip as `currentTarget` (`useDropMenu.js:66-69`); labels use `showPop` and `add` from `useTicketFields.js:278-316`. `DropMenu` already exposes `show(el)` (`DropMenu.vue:33`).
- Menus and popovers open: detected by `.dk-menu, .dk-pop`, the selector `useFocusTrap.js:21` already uses.
- Escape stays where DEV-0049 put it (`useTicketPanel`'s handler closes the open document first, then the ticket), so the drawer group lists Esc for the modal only.

Confidence is high on each piece. The code in this plan was applied, on top of DEV-0049's, to a scratch copy of `web/` on 2026-11-01: lint, Prettier, Stylelint, cspell, the Vitest suite and the build passed, and a headless run showed `r` opening the spec and `j` opening the next ticket.

## Batching

- Tasks 1 and 2 go to one implementer.
- Tasks 3 and 4 go to one implementer.
- Task 5 needs only Task 1 and can run in parallel with Tasks 2 to 4; Task 6 needs everything before it.

---

## Phase 1: One shortcut table for the board's keys and the modal

The board's keys and the Keyboard shortcuts modal read one table. Nothing visible changes except that the modal gains a section heading and a viewer without write access no longer sees `c` and the Alt+arrow moves. Testable alone: the board keys still work and the modal lists the same rows.

### Task 1: The shortcut table, and the board keys read from it

**Files:**
- Create: `web/src/composables/useShortcutTable.js`
- Modify: `web/src/composables/useShortcuts.js`
- Test: `web/tests/useShortcutTable.test.js`

**Interfaces:**
- Consumes: `useMeta() -> { canWrite: ComputedRef<boolean> }`; `useOverlay() -> { isAnyOpen: ComputedRef<boolean> }`; the existing `useCommandPalette().toggle(query)`, `useSettingsModal().toggle()`, `useShortcutsModal().open()`, `useSidebar() -> { toggle, closeOnEscape }`, `useNewTicket().open(lane)`, `useBoard() -> { columns, tickets }`.
- Produces: `useShortcutTable() -> { visibleGroups(canWrite: boolean): Group[], findRow(scope: 'board'|'drawer', e: KeyboardEvent): Row|undefined, isTyping(el: Element|null): boolean }`, where `Group = { scope, title, rows }` and `Row = { keys: string[], label: string, write?: true, key?: string|RegExp, mod?: true, shift?: true, action?: string }`.

- [x] **Step 1: Write the failing test** `web/tests/useShortcutTable.test.js`:

```js
import { describe, expect, it } from 'vitest';
import { useShortcutTable } from '@/composables/useShortcutTable.js';

const { visibleGroups, findRow, isTyping } = useShortcutTable();

// A key event as a document listener receives it.
const key = (name, mods = {}) => ({
  key: name,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});

describe('the shortcut table', () => {
  it('finds the board row a chord runs', () => {
    expect(findRow('board', key('p', { ctrlKey: true }))?.action).toBe('search');
    expect(findRow('board', key('P', { metaKey: true, shiftKey: true }))?.action).toBe('command');
    expect(findRow('board', key(',', { ctrlKey: true }))?.action).toBe('settings');
  });

  it('matches a plain key as typed, and never with Ctrl or Cmd held', () => {
    expect(findRow('board', key('c'))?.action).toBe('newTicket');
    expect(findRow('board', key('C', { shiftKey: true }))).toBeUndefined();
    expect(findRow('board', key('c', { ctrlKey: true }))).toBeUndefined();
    expect(findRow('board', key('?', { shiftKey: true }))?.action).toBe('shortcuts');
    expect(findRow('board', key('['))?.action).toBe('sidebar');
  });

  it('leaves the rows without an action to their own listeners', () => {
    expect(findRow('board', key('/'))).toBeUndefined();
    expect(findRow('board', key('Escape'))).toBeUndefined();
  });

  it('lists the board rows in the order the modal shows them', () => {
    expect(visibleGroups(true).map((g) => g.title)).toEqual(['On the board']);
    expect(visibleGroups(true)[0].rows.map((r) => r.label)).toEqual([
      'Search tickets',
      'Run a command',
      'Open settings',
      'Filter the board',
      'Clear the board filter',
      'New ticket',
      'Move between cards',
      'Move the focused card',
      'Open the focused ticket',
      'Close the ticket or a dialog',
      'Toggle the sidebar',
      'Show this list',
    ]);
  });

  it('leaves the write rows out for a viewer without write access', () => {
    const labels = visibleGroups(false)[0].rows.map((r) => r.label);
    expect(labels).not.toContain('New ticket');
    expect(labels).not.toContain('Move the focused card');
    expect(labels).toHaveLength(10);
  });

  it('knows an element that takes typing', () => {
    expect(isTyping({ tagName: 'INPUT' })).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isTyping({ tagName: 'BUTTON', isContentEditable: false })).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useShortcutTable.test.js` → FAIL (`Failed to resolve import "@/composables/useShortcutTable.js"`).
- [x] **Step 3: Create** `web/src/composables/useShortcutTable.js`:

```js
// Every keyboard shortcut on the board, as data. The Keyboard shortcuts modal lists them from here and the key handlers
// look them up here, so the list always says what the keys do. Each group has a scope and a title. Each row has the
// keys the modal shows ('Mod' is Ctrl, or the Command key on a Mac; 'to' is a word between two keys), its label, and
// write: true when it changes tickets, so a board without write access leaves it out. A row that a handler runs also
// has key, the KeyboardEvent.key that runs it (lowercase in a chord with Mod), mod and shift for a chord, and the name
// of its action. Rows without an action are run by the board's own listeners and are listed for the modal only.
const GROUPS = [
  {
    scope: 'board',
    title: 'On the board',
    rows: [
      { keys: ['Mod', 'P'], label: 'Search tickets', key: 'p', mod: true, action: 'search' },
      { keys: ['Mod', 'Shift', 'P'], label: 'Run a command', key: 'p', mod: true, shift: true, action: 'command' },
      { keys: ['Mod', ','], label: 'Open settings', key: ',', mod: true, action: 'settings' },
      { keys: ['/'], label: 'Filter the board' },
      { keys: ['Esc'], label: 'Clear the board filter' },
      { keys: ['c'], label: 'New ticket', key: 'c', action: 'newTicket', write: true },
      { keys: ['←', '↑', '↓', '→'], label: 'Move between cards' },
      { keys: ['Alt', '←', '↑', '↓', '→'], label: 'Move the focused card', write: true },
      { keys: ['Enter'], label: 'Open the focused ticket' },
      { keys: ['Esc'], label: 'Close the ticket or a dialog' },
      { keys: ['['], label: 'Toggle the sidebar', key: '[', action: 'sidebar' },
      { keys: ['?'], label: 'Show this list', key: '?', action: 'shortcuts' },
    ],
  },
];

// Whether a key event is the row's key. A chord with Mod names its key in lowercase and must match Shift exactly and
// have no Alt. A plain key matches KeyboardEvent.key as typed, so y and Shift+Y can be two rows, and never runs with
// Ctrl or Cmd held.
function matches(row, e) {
  if (!row.key || !!row.mod !== (e.ctrlKey || e.metaKey)) return false;
  if (row.mod) return !e.altKey && !!row.shift === e.shiftKey && e.key.toLowerCase() === row.key;
  return row.key instanceof RegExp ? row.key.test(e.key) : row.key === e.key;
}

/**
 * The shortcut table and the lookups on it.
 *
 * @returns {{
 *   visibleGroups: (canWrite: boolean) => Array<{ scope: string, title: string, rows: object[] }>,
 *   findRow: (scope: string, e: KeyboardEvent) => object | undefined,
 *   isTyping: (el: Element | null) => boolean,
 * }} The groups a viewer sees, the row a key event runs, and whether an element takes typed text.
 */
export function useShortcutTable() {
  const visibleGroups = (canWrite) => GROUPS.map((g) => ({ ...g, rows: g.rows.filter((r) => canWrite || !r.write) }));
  const findRow = (scope, e) => GROUPS.find((g) => g.scope === scope)?.rows.find((r) => matches(r, e));
  const isTyping = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  return { visibleGroups, findRow, isTyping };
}
```

- [x] **Step 4: Run it, watch it pass:** same command → PASS (6 tests).
- [x] **Step 5: Read the board keys from the table.** Replace the body of `web/src/composables/useShortcuts.js` with:

```js
import { onBeforeUnmount, onMounted } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicket } from '@/composables/useNewTicket.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

// The app-wide keys, looked up in the shared shortcut table. Each opens or toggles a dialog or the sidebar through its
// composable. The chords work everywhere; the plain keys stay quiet while a dialog or the palette is open or a field
// takes the typing.
export function useShortcuts() {
  const { toggle: palette } = useCommandPalette();
  const { toggle: settings } = useSettingsModal();
  const { open: shortcuts } = useShortcutsModal();
  const { toggle: side, closeOnEscape: escape } = useSidebar();
  const { isAnyOpen } = useOverlay();
  const overlay = () => isAnyOpen.value;
  const { columns, tickets } = useBoard();
  const { canWrite } = useMeta();
  const { open: newTicket } = useNewTicket();
  const { findRow, isTyping } = useShortcutTable();

  // The lane of the card holding focus, else the first shown lane; nothing when no lane is shown.
  function newTicketLane() {
    const code = document.activeElement?.closest('[data-code]')?.dataset.code;
    const card = tickets.value.find((t) => t.code === code);
    return card?.column ?? columns.value.find((c) => !c.hidden)?.name;
  }

  // What each action of the table does. newTicket returns false when no lane is shown, so the key is left alone.
  const actions = {
    search: () => palette(''),
    command: () => palette('>'),
    settings: () => settings(),
    shortcuts: () => shortcuts(),
    sidebar: () => side(),
    newTicket: () => {
      const lane = newTicketLane();
      if (!lane) return false;
      newTicket(lane);
    },
  };

  function onKey(e) {
    if (e.key === 'Escape') {
      if (!overlay() && escape()) e.preventDefault();
      return;
    }
    const row = findRow('board', e);
    if (!row?.action || (row.write && !canWrite.value)) return;
    if (!row.mod && (overlay() || isTyping(e.target) || e.altKey)) return;
    if (actions[row.action]() === false) return;
    e.preventDefault();
  }

  onMounted(() => document.addEventListener('keydown', onKey));
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
}
```

- [x] **Step 6: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 7: Commit:** `git add -A web && git commit -m "feat(web): read the board's keys from one shortcut table"`.

### Task 2: The Keyboard shortcuts modal built from the table

**Files:**
- Modify: `web/src/components/shortcuts/ShortcutsModal.vue`

**Interfaces:**
- Consumes: `useShortcutTable() -> { visibleGroups(canWrite) }`; `useMeta() -> { canWrite }`; `useShortcutsModal() -> { isOpen, close }`; `Kbd` with `mod` for the platform's command key.
- Produces: no new exports.

- [x] **Step 1: Replace** `web/src/components/shortcuts/ShortcutsModal.vue` with:

```vue
<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Kbd from '@/components/controls/Kbd.vue';
import Modal from '@/components/controls/Modal.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';

// The Keyboard shortcuts list: one titled section per group of the shared shortcut table, the same rows the key
// handlers read. Rows that change tickets are left out for a viewer without write access.
const { isOpen, close } = useShortcutsModal();
const { canWrite } = useMeta();
const { visibleGroups } = useShortcutTable();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" title="Keyboard shortcuts" backdrop-class="dk-shortcuts" autofocus-close @close="close">
        <div class="dialog-body">
          <section
            v-for="g in visibleGroups(canWrite)"
            :key="g.scope"
            class="dk-keys-group"
            :aria-labelledby="`keys-${g.scope}`"
          >
            <h3 :id="`keys-${g.scope}`" class="section-label">{{ g.title }}</h3>
            <dl class="dk-keys">
              <template v-for="r in g.rows" :key="r.label">
                <dt>{{ r.label }}</dt>
                <dd>
                  <template v-for="(k, i) in r.keys" :key="i">
                    <Kbd v-if="k === 'Mod'" mod />
                    <span v-else-if="k === 'to'" class="dk-keys-to">to</span>
                    <Kbd v-else>{{ k }}</Kbd>
                  </template>
                </dd>
              </template>
            </dl>
          </section>
        </div>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-keys-group + .dk-keys-group {
  margin-top: 22px;
}
.dk-keys-group .section-label {
  margin: 0 0 12px;
}
.dk-keys {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px 20px;
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-keys dd {
  margin: 0;
  display: inline-flex;
  gap: 4px;
  justify-content: flex-end;
}
/* The word between the first and the last key of a range, such as 1 to 9 */
.dk-keys-to {
  align-self: center;
  padding: 0 2px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .dk-shortcuts :deep(.dialog) {
    max-height: 90dvh;
  }
  .backdrop.dk-shortcuts:not(.dk-leaving) :deep(.dialog) {
    animation: dk-sheet-in var(--dur) var(--ease-out);
  }
  .backdrop.dk-shortcuts.dk-leaving :deep(.dialog) {
    animation: dk-sheet-out 140ms var(--ease) forwards;
  }
}
</style>
```

- [x] **Step 2: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 3: Commit:** `git add -A web && git commit -m "feat(web): build the keyboard shortcuts list from the shortcut table"`.

### Testing

- [x] **Unit** · `web/tests/useShortcutTable.test.js`: chords with Mod and Shift, plain keys as typed and never with Ctrl, rows without an action, the board rows in order, write rows hidden without write access, typing detection. The whole suite stays green (`cd /storage/development/lioneil/diskette/web && npm test`).
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0.
- [x] **Verification** · Spec VP-1 (the board group): tick only after its Verified when holds for the board group (use the `verification` skill).

##### Manual *(covers VP-1, board group)*

1. Build: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Start the server in the background: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7749 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
3. Write a script in `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` that launches Chrome with `chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })`, opens http://localhost:7749/board at 1440 × 900, and records `pageerror` events and console errors.
4. Press `?`. Expect the "Keyboard shortcuts" dialog with one section headed "On the board" and twelve rows, in order: Search tickets (Ctrl P), Run a command (Ctrl Shift P), Open settings (Ctrl ,), Filter the board (/), Clear the board filter (Esc), New ticket (c), Move between cards (← ↑ ↓ →), Move the focused card (Alt ← ↑ ↓ →), Open the focused ticket (Enter), Close the ticket or a dialog (Esc), Toggle the sidebar ([), Show this list (?). Press Escape.
5. Press Ctrl+P: the palette opens with an empty query; Escape. Press Ctrl+Shift+P: the palette opens with `>`; Escape. Press Ctrl+,: Settings opens; Escape. Press `[` twice: the sidebar hides and shows.
6. Focus the DEV-0006 card (`page.focus('[data-code="DEV-0006"]')`) and press `c`. Expect the New ticket modal with the Backlog lane. Press Escape.
7. In a new context, route `**/api/v1/meta` through `route.fetch()` and fulfil it with the same JSON and `can_write: false`. Open http://localhost:7749/board, press `?`: ten rows, without "New ticket" and "Move the focused card". Escape, focus the DEV-0006 card, press `c`: no modal opens.
8. In a context with the init script `localStorage.setItem('diskette.theme', 'dark')`, open the modal and save a screenshot to `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/keys-dark.png`; the heading and keys read clearly.
9. Expect no page errors and no console errors.
10. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid)`.

---

## Phase 2: The header button and the ⋯ menu

The header's Copy file path button becomes "Read the spec", Copy link moves into the ⋯ menu with Copy file path, and the menu shows for read-only viewers with the copy items only. Testable alone.

### Task 3: Copy items in the ⋯ menu for every viewer

**Files:**
- Modify: `web/src/composables/useTicketActions.js` (rewritten)
- Modify: `web/src/components/ticket/TicketMenu.vue` (rewritten)
- Test: `web/tests/useTicketActions.test.js`

**Interfaces:**
- Consumes: `useConfirm() -> { ask(options): Promise<boolean> }`; `useTicketRoute() -> { close() }`; `useCopy() -> { copyPath(path), copyTicketLink(code) }`; `useMeta() -> { canWrite }`; `DropMenu` exposing `show(el, opener?)`; `writes.archive(code)`, `writes.remove(code)`.
- Produces: `useTicketActions(ticket, writes, { menu, trigger }) -> { items: ComputedRef<Item[]>, run(key): Promise<unknown>, open(): void }`; `<TicketMenu :ticket :writes>` exposing `open()`.

- [x] **Step 1: Write the failing test** `web/tests/useTicketActions.test.js`:

```js
import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ canWrite: null, ask: null, close: null, copyPath: null, copyTicketLink: null }));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: fake.canWrite }) }));
vi.mock('@/composables/useConfirm.js', () => ({ useConfirm: () => ({ ask: (o) => fake.ask(o) }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ close: () => fake.close() }) }));
vi.mock('@/composables/useCopy.js', () => ({
  useCopy: () => ({ copyPath: (p) => fake.copyPath(p), copyTicketLink: (c) => fake.copyTicketLink(c) }),
}));

import { useTicketActions } from '@/composables/useTicketActions.js';

const TICKET = {
  code: 'DEV-0033',
  path: 'docs/dev/done/DEV-0033/DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md',
};
const writes = { archive: vi.fn(async () => true), remove: vi.fn(async () => true) };
const els = () => ({ menu: ref({ show: vi.fn() }), trigger: ref({ $el: { tagName: 'BUTTON' } }) });

describe('the more actions menu', () => {
  beforeEach(() => {
    fake.canWrite = ref(true);
    fake.ask = vi.fn(async () => true);
    fake.close = vi.fn();
    fake.copyPath = vi.fn();
    fake.copyTicketLink = vi.fn();
  });

  it('offers the copy items, then archive and delete with write access', () => {
    const { items } = useTicketActions(TICKET, writes, els());
    expect(items.value.map((i) => i.key)).toEqual(['link', 'path', 'archive', 'delete']);
  });

  it('offers only the copy items without write access', () => {
    fake.canWrite.value = false;
    expect(useTicketActions(TICKET, writes, els()).items.value.map((i) => i.key)).toEqual(['link', 'path']);
    fake.canWrite.value = true;
    expect(useTicketActions(TICKET, null, els()).items.value.map((i) => i.key)).toEqual(['link', 'path']);
  });

  it('copies the link and the file path', () => {
    const { run } = useTicketActions(TICKET, writes, els());
    run('link');
    run('path');
    expect(fake.copyTicketLink).toHaveBeenCalledWith('DEV-0033');
    expect(fake.copyPath).toHaveBeenCalledWith(TICKET.path);
  });

  it('archives after asking, and closes the drawer', async () => {
    await useTicketActions(TICKET, writes, els()).run('archive');
    expect(fake.ask).toHaveBeenCalled();
    expect(writes.archive).toHaveBeenCalledWith('DEV-0033');
    expect(fake.close).toHaveBeenCalled();
  });

  it('opens the menu under its button', () => {
    const parts = els();
    useTicketActions(TICKET, writes, parts).open();
    expect(parts.menu.value.show).toHaveBeenCalledWith(parts.trigger.value.$el);
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useTicketActions.test.js` → FAIL (`items.value` is undefined; `open` is not a function).
- [x] **Step 3: Replace** `web/src/composables/useTicketActions.js` with:

```js
import { computed, toValue } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useCopy } from '@/composables/useCopy.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// Copying works on any board; archiving and deleting need write access. Each item names its glyph.
const COPY_ITEMS = [
  { key: 'link', label: 'Copy link', glyph: 'link' },
  { key: 'path', label: 'Copy file path', glyph: 'copy' },
];
const WRITE_ITEMS = [
  { key: 'archive', label: 'Archive', glyph: 'archive' },
  { key: 'delete', label: 'Delete permanently', glyph: 'trash-2', danger: true },
];

/**
 * The actions of the drawer header's More actions menu. Copying works for every viewer; archiving and deleting ask
 * first, and close the drawer once the ticket is gone.
 *
 * @param {import('vue').MaybeRefOrGetter<{ code: string, path: string }>} ticket - The open ticket.
 * @param {object | null} writes - The ticket's write store; null leaves out archive and delete.
 * @param {object} els - The menu's parts.
 * @param {import('vue').Ref} els.menu - The DropMenu, which exposes show(el).
 * @param {import('vue').Ref} els.trigger - The More actions button.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   run: (key: string) => Promise<unknown>,
 *   open: () => void,
 * }} The menu's items, what a pick does, and a way to open the menu from a key.
 */
export function useTicketActions(ticket, writes, { menu, trigger }) {
  const { ask } = useConfirm();
  const { close } = useTicketRoute();
  const { copyPath, copyTicketLink } = useCopy();
  const { canWrite } = useMeta();

  const items = computed(() => (canWrite.value && writes ? [...COPY_ITEMS, ...WRITE_ITEMS] : COPY_ITEMS));

  async function archive(code) {
    const ok = await ask({
      title: `Archive ${code}?`,
      message: 'It moves to the archived column, hidden from the board.',
      action: 'Archive',
    });
    if (ok && (await writes.archive(code))) close();
  }

  async function remove(code) {
    const ok = await ask({
      title: `Delete ${code} permanently?`,
      message: "This removes the ticket's folder with its documents and comments.",
      action: 'Delete',
      typed: code,
    });
    if (ok && (await writes.remove(code))) close();
  }

  async function run(key) {
    const t = toValue(ticket);
    if (key === 'link') return copyTicketLink(t.code);
    if (key === 'path') return copyPath(t.path);
    return key === 'archive' ? archive(t.code) : remove(t.code);
  }

  /** Opens the menu under its button, as a click on it would. */
  const open = () => menu.value?.show(trigger.value?.$el);

  return { items, run, open };
}
```

- [x] **Step 4: Replace** `web/src/components/ticket/TicketMenu.vue` with:

```vue
<script setup>
import { useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useTicketActions } from '@/composables/useTicketActions.js';

/**
 * The drawer header's More actions menu: copy the ticket's link or its file path and, with write access, archive the
 * ticket or delete it for good. open() opens it from the keyboard.
 *
 * @typedef {Object} Props
 * @property {Object} ticket - The open ticket.
 * @property {Object|null} [writes=null] - The ticket's write store; without it the menu offers only the copy items.
 */

/** @type {Props} */
const props = defineProps({
  ticket: { type: Object, required: true },
  writes: { type: Object, default: null },
});

const menu = useTemplateRef('menu');
const trigger = useTemplateRef('trigger');
const { items, run, open } = useTicketActions(() => props.ticket, props.writes, { menu, trigger });

defineExpose({ open });
</script>

<template>
  <DropMenu ref="menu" :items="items" role="menuitem" :keep-open="false" @pick="run">
    <template #lead="{ item }">
      <IconLink v-if="item.glyph === 'link'" />
      <IconCopy v-else-if="item.glyph === 'copy'" />
      <IconArchive v-else-if="item.glyph === 'archive'" />
      <IconTrash2 v-else-if="item.glyph === 'trash-2'" />
    </template>
    <template #trigger="{ open: expanded, toggle }">
      <Button
        ref="trigger"
        icon-only
        aria-label="More actions"
        title="More actions"
        aria-haspopup="menu"
        :aria-expanded="expanded"
        @click="toggle"
      >
        <IconEllipsis />
      </Button>
    </template>
  </DropMenu>
</template>
```

- [x] **Step 5: Run it, watch it pass:** same test command → PASS (5 tests).
- [x] **Step 6: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 7: Commit:** `git add -A web && git commit -m "feat(web): copy a ticket's link or file path from its more actions menu"`.

### Task 4: Read the spec from the header

**Files:**
- Modify: `web/src/composables/useTicketPanel.js`
- Modify: `web/src/components/ticket/ItemDetail.vue` (header)

**Interfaces:**
- Consumes, from DEV-0049: `useTicketPanel(props, onClose, { closeBtn, bodyEl }) -> { offline, ticket, notFound, error, root, docs, documents, writes, copyCode, copyLink, copyPath }`, where `docs` is a `ComputedRef<Array<{ kind: string, path: string }>>` with the spec first, then the plan, then the other documents, and `documents` is what `useDocumentDrawer({ ticket, docs })` returns: `{ path: ComputedRef<string>, doc: ComputedRef<{ kind: string, path: string } | null>, byReader: Ref<boolean>, isOpen(path: string): boolean, open(path: string): Promise<void>, close(options?: { returnFocus?: boolean }): Promise<void>, toggle(path: string, options?: { returnFocus?: boolean }): Promise<void>, focusRow(path: string): void }`. `ItemDetail.vue` already takes `documents` from `useTicketPanel(...)`. From Task 3: `<TicketMenu :ticket :writes>`, whose `writes` may be null.
- Produces: `useTicketPanel(...)` also returns `spec: ComputedRef<{ kind: 'spec', path: string } | null>`.

- [x] **Step 1: The spec.** In `web/src/composables/useTicketPanel.js`, after `docs`, add `const spec = computed(() => docs.value.find((d) => d.kind === 'spec') ?? null);` and add `spec` to the returned object.
- [x] **Step 2: The header.** DEV-0049 left the header as it was. In `web/src/components/ticket/ItemDetail.vue`, replace from `<template v-if="shown">` (the two header `CopyButton`s) through `<TicketMenu v-if="shown && canWrite && writes" :ticket="shown" :writes="writes" />` with:

```html
      <Button
        v-if="spec"
        icon-only
        :aria-pressed="documents.isOpen(spec.path)"
        aria-label="Read the spec"
        title="Read the spec"
        @click="documents.toggle(spec.path)"
      >
        <IconNotebookPen />
      </Button>
      <TicketMenu v-if="shown" :ticket="shown" :writes="writes" />
```

Replace `import IconLink from '@/components/icons/IconLink.vue';` with `import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';`, add `spec` to the names taken from `useTicketPanel(...)`, and drop `copyLink` and `copyPath` from them, which the template no longer reads.

- [x] **Step 3: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 4: Commit:** `git add -A web && git commit -m "feat(web): read the spec from the ticket drawer header"`.

### Testing

- [x] **Unit** · `web/tests/useTicketActions.test.js`: items for a writer and a viewer, both copies, archive asks and closes, open shows the menu under its button.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0.
- [x] **Verification** · Spec VP-2: tick only after its Verified when holds (use the `verification` skill).

##### Manual *(covers VP-2)*

1. Build: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Start the server: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7749 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
3. In a playwright script under `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` (Chrome at `/usr/bin/google-chrome`, headless, clipboard permissions granted with `context.grantPermissions(['clipboard-read', 'clipboard-write'])`), open http://localhost:7749/board/DEV-0033 at 1440 × 900.
4. The header reads, left to right: the type glyph, `DEV-0033` with its copy button, "Read the spec" (`aria-pressed="false"`), "More actions", "Close ticket". No "Copy file path" or "Copy link" button is in the header.
5. Click "Read the spec": the document drawer opens with the spec and the button is `aria-pressed="true"`. Click it again: the drawer closes and focus stays on the button.
6. Click "More actions": the menu lists Copy link, Copy file path, Archive, Delete permanently. Click Copy link: the toast says "Link copied" and the clipboard holds `http://localhost:7749/board/DEV-0033`. Open the menu, click Copy file path: the clipboard holds `/storage/development/lioneil/diskette/docs/dev/done/DEV-0033/DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md`.
7. Open http://localhost:7749/board/DEV-0022: no "Read the spec" button.
8. Read-only: in a new context, route `**/api/v1/meta` to the same JSON with `can_write: false`, open DEV-0033. "More actions" lists only Copy link and Copy file path; the Spec row and "Read the spec" open the document as before; no "Add document" button shows.
9. Expect no page errors and no console errors.
10. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid)`.

---

## Phase 3: Keys in the ticket drawer

The drawer group joins the shortcut table, `useDrawerShortcuts` runs it, the fields, the description and the ⋯ menu are reached from the keys, rows show their number, tooltips name their keys, and the modal lists the new group. Testable alone.

### Task 5: The drawer keys

**Files:**
- Modify: `web/src/composables/useShortcutTable.js` (the drawer group)
- Create: `web/src/composables/useDrawerShortcuts.js`
- Test: `web/tests/useShortcutTable.test.js` (added cases), `web/tests/useDrawerShortcuts.test.js`

**Interfaces:**
- Consumes, from DEV-0049: the open-document state `documents` as `useDocumentDrawer` returns it, of which this task calls `toggle(path: string, options?: { returnFocus?: boolean }): Promise<void>` (closes the document at `path` when it is open, else opens it; with `returnFocus` a close puts the focus on its row) and `close(options?: { returnFocus?: boolean }): Promise<void>`; and `cover`, the `ComputedRef<boolean>` from `useDrawerStack({ code, open }).cover`, true while an open document covers the ticket drawer (below 940 px and on a phone).
- Consumes: `useShortcutTable() -> { findRow, isTyping }`; `useBoard() -> { tickets: Ref<Ticket[]> }`; `useBoardView() -> { viewColumns: ComputedRef<Array<{ name, tickets }>> }`; `useMeta() -> { canWrite }`; `useOverlay() -> { isAnyOpen }`; `useTicketRoute() -> { open(code) }`.
- Produces: `useDrawerShortcuts({ ticket: MaybeRefOrGetter<Ticket|null>, docs: MaybeRefOrGetter<Doc[]>, documents: { toggle(path, options), close(options) }, cover: MaybeRefOrGetter<boolean>, fields: Ref<{ openField(field) }|null>, description: Ref<{ edit() }|null>, menu: Ref<{ open() }|null>, copyLink(): void, copyPath(): void }) -> void`.

- [x] **Step 1: Write the failing tests.** Add to `web/tests/useShortcutTable.test.js`, inside the `describe`:

```js
  it('finds the drawer row a key runs', () => {
    expect(findRow('drawer', key('j'))?.action).toBe('next');
    expect(findRow('drawer', key('5'))?.action).toBe('document');
    expect(findRow('drawer', key('0'))).toBeUndefined();
    expect(findRow('drawer', key('y'))?.action).toBe('copyLink');
    expect(findRow('drawer', key('Y', { shiftKey: true }))?.action).toBe('copyPath');
    expect(findRow('drawer', key('p', { ctrlKey: true }))).toBeUndefined();
  });

  it('lists the drawer group, and leaves its write rows out for a viewer without write access', () => {
    expect(visibleGroups(true).map((g) => g.title)).toEqual(['On the board', 'In the ticket drawer']);
    expect(visibleGroups(true)[1].rows).toHaveLength(13);
    const labels = visibleGroups(false)[1].rows.map((r) => r.label);
    expect(labels).not.toContain('Edit the description');
    expect(labels).not.toContain('Move to another column');
    expect(labels).toContain('Read the spec');
    expect(labels).toHaveLength(8);
  });
```

and change the earlier `expect(visibleGroups(true).map((g) => g.title)).toEqual(['On the board']);` to read `expect(visibleGroups(true)[0].title).toBe('On the board');`.

`web/tests/useDrawerShortcuts.test.js`:

```js
// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const board = vi.hoisted(() => ({ tickets: null, viewColumns: null, canWrite: null, opened: [] }));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ tickets: board.tickets }) }));
vi.mock('@/composables/useBoardView.js', () => ({ useBoardView: () => ({ viewColumns: board.viewColumns }) }));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ canWrite: board.canWrite }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: (c) => board.opened.push(c) }) }));

import { useOverlay } from '@/composables/useOverlay.js';
import { useDrawerShortcuts } from '@/composables/useDrawerShortcuts.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md' };
const PLAN = { kind: 'plan', path: 'docs/dev/done/DEV-0010/DEV-0010-plan-sprints.md' };

// Lets the actions that wait for the document to close run.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// Presses a key on target, as the browser would, and returns the event.
function press(key, options = {}, target = document.body) {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  target.dispatchEvent(e);
  return e;
}

let scope;
let deps;

describe('the ticket drawer keys', () => {
  beforeEach(() => {
    document.body.innerHTML = '<input id="field">';
    const done = [
      { code: 'DEV-0009', column: 'done' },
      { code: 'DEV-0010', column: 'done' },
      { code: 'DEV-0002', column: 'done' },
    ];
    board.tickets = ref(done);
    board.viewColumns = ref([{ name: 'done', tickets: done }]);
    board.canWrite = ref(true);
    board.opened = [];
    deps = {
      ticket: ref({ code: 'DEV-0010', column: 'done' }),
      docs: ref([SPEC, PLAN]),
      documents: { toggle: vi.fn(), close: vi.fn(async () => {}) },
      cover: ref(false),
      fields: ref({ openField: vi.fn() }),
      description: ref({ edit: vi.fn() }),
      menu: ref({ open: vi.fn() }),
      copyLink: vi.fn(),
      copyPath: vi.fn(),
    };
    scope = effectScope();
    scope.run(() => useDrawerShortcuts(deps));
  });

  afterEach(() => {
    scope.stop();
    useOverlay().close({ restore: false });
  });

  it('opens the next and the previous ticket in the column', () => {
    expect(press('j').defaultPrevented).toBe(true);
    press('k');
    expect(board.opened).toEqual(['DEV-0002', 'DEV-0009']);
  });

  it('stops at the end of the column', () => {
    deps.ticket.value = { code: 'DEV-0002', column: 'done' };
    press('j');
    expect(board.opened).toEqual([]);
  });

  it('steps in the board order when a filter hides the open ticket', () => {
    board.viewColumns.value = [{ name: 'done', tickets: [{ code: 'DEV-0009', column: 'done' }] }];
    press('j');
    expect(board.opened).toEqual(['DEV-0002']);
  });

  it('toggles the spec and the document at a place in the list, with focus back on its row', () => {
    press('r');
    press('2');
    press('3');
    expect(deps.documents.toggle.mock.calls).toEqual([
      [SPEC.path, { returnFocus: true }],
      [PLAN.path, { returnFocus: true }],
    ]);
  });

  it('opens the fields, the description and the menu', async () => {
    press('m');
    press('a');
    press('p');
    press('l');
    press('e');
    press('.');
    await settle();
    expect(deps.fields.value.openField.mock.calls).toEqual([['column'], ['assignee'], ['priority'], ['labels']]);
    expect(deps.description.value.edit).toHaveBeenCalled();
    expect(deps.menu.value.open).toHaveBeenCalled();
  });

  it('copies the link and the file path', () => {
    press('y');
    press('Y', { shiftKey: true });
    expect(deps.copyLink).toHaveBeenCalledTimes(1);
    expect(deps.copyPath).toHaveBeenCalledTimes(1);
  });

  it('leaves the write keys alone without write access', async () => {
    board.canWrite.value = false;
    expect(press('m').defaultPrevented).toBe(false);
    press('e');
    await settle();
    expect(deps.fields.value.openField).not.toHaveBeenCalled();
    expect(deps.description.value.edit).not.toHaveBeenCalled();
    press('y');
    expect(deps.copyLink).toHaveBeenCalled();
  });

  it('closes a covering document before a field key', async () => {
    deps.cover.value = true;
    press('m');
    await settle();
    expect(deps.documents.close).toHaveBeenCalled();
    expect(deps.documents.close.mock.invocationCallOrder[0]).toBeLessThan(
      deps.fields.value.openField.mock.invocationCallOrder[0],
    );
  });

  it('stays quiet while typing, with Ctrl, Cmd or Alt, or with a dialog or a menu open', () => {
    press('j', {}, document.getElementById('field'));
    press('j', { ctrlKey: true });
    press('j', { metaKey: true });
    press('j', { altKey: true });
    useOverlay().open('settings');
    press('j');
    useOverlay().close({ restore: false });
    document.body.insertAdjacentHTML('beforeend', '<div class="dk-menu"></div>');
    press('j');
    expect(board.opened).toEqual([]);
  });

  it('stays quiet while the ticket loads', () => {
    deps.ticket.value = null;
    press('j');
    press('y');
    expect(board.opened).toEqual([]);
    expect(deps.copyLink).not.toHaveBeenCalled();
  });

  it('stops listening when its scope ends', () => {
    scope.stop();
    press('j');
    expect(board.opened).toEqual([]);
  });
});
```

- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useShortcutTable.test.js tests/useDrawerShortcuts.test.js` → FAIL (no drawer group; `useDrawerShortcuts.js` does not resolve).
- [x] **Step 3: The drawer group.** In `web/src/composables/useShortcutTable.js`, add a second entry to `GROUPS`:

```js
  {
    scope: 'drawer',
    title: 'In the ticket drawer',
    rows: [
      { keys: ['J'], label: 'Open the next ticket in the column', key: 'j', action: 'next' },
      { keys: ['K'], label: 'Open the previous ticket in the column', key: 'k', action: 'previous' },
      { keys: ['R'], label: 'Read the spec', key: 'r', action: 'spec' },
      {
        keys: ['1', 'to', '9'],
        label: 'Read the document at that place in the list',
        key: /^[1-9]$/,
        action: 'document',
      },
      { keys: ['E'], label: 'Edit the description', key: 'e', action: 'edit', write: true },
      { keys: ['M'], label: 'Move to another column', key: 'm', action: 'move', write: true },
      { keys: ['A'], label: 'Change the assignee', key: 'a', action: 'assignee', write: true },
      { keys: ['P'], label: 'Change the priority', key: 'p', action: 'priority', write: true },
      { keys: ['L'], label: 'Edit the labels', key: 'l', action: 'labels', write: true },
      { keys: ['Y'], label: 'Copy the link', key: 'y', action: 'copyLink' },
      { keys: ['Shift', 'Y'], label: 'Copy the file path', key: 'Y', action: 'copyPath' },
      { keys: ['.'], label: 'Open more actions', key: '.', action: 'more' },
      // Escape runs with the ticket drawer's own Escape handler, so it has no action here.
      { keys: ['Esc'], label: 'Close the document, then the ticket' },
    ],
  },
```

- [x] **Step 4: Create** `web/src/composables/useDrawerShortcuts.js`:

```js
import { nextTick, onScopeDispose, toValue } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * The keys that work while the ticket drawer is open, looked up in the drawer group of the shared shortcut table. A
 * key runs only with no Ctrl, Cmd or Alt held, nothing being typed, and no dialog, palette, menu or popover open; a
 * row that needs write access does nothing on a board without it. The field, description and More actions keys first
 * close a document that covers the ticket, so they act on the ticket the reader can then see.
 *
 * @param {object} drawer - What the open ticket drawer offers.
 * @param {import('vue').MaybeRefOrGetter<object | null>} drawer.ticket - The ticket on screen, or null while it loads.
 * @param {import('vue').MaybeRefOrGetter<Array<{ kind: string, path: string }>>} drawer.docs - Its documents, in the
 *   order the Documents section lists them.
 * @param {{ toggle: Function, close: Function }} drawer.documents - The document drawer's state.
 * @param {import('vue').MaybeRefOrGetter<boolean>} drawer.cover - Whether an open document covers the ticket.
 * @param {import('vue').Ref<{ openField: (field: string) => void } | null>} drawer.fields - The ticket's fields.
 * @param {import('vue').Ref<{ edit: () => void } | null>} drawer.description - The ticket's description.
 * @param {import('vue').Ref<{ open: () => void } | null>} drawer.menu - The More actions menu.
 * @param {() => void} drawer.copyLink - Copies the ticket's link.
 * @param {() => void} drawer.copyPath - Copies the ticket's file path.
 */
export function useDrawerShortcuts({ ticket, docs, documents, cover, fields, description, menu, copyLink, copyPath }) {
  const { tickets } = useBoard();
  const { viewColumns } = useBoardView();
  const { canWrite } = useMeta();
  const { isAnyOpen } = useOverlay();
  const { open: openTicket } = useTicketRoute();
  const { findRow, isTyping } = useShortcutTable();

  // The ticket before (by -1) or after (by 1) the open one in its column, in the order the board shows them, or in
  // the board's own order when a filter hides the open ticket. It stops at the ends of the column.
  function step(by) {
    const t = toValue(ticket);
    const shown = viewColumns.value.find((c) => c.name === t.column)?.tickets.map((x) => x.code) ?? [];
    const lane = shown.includes(t.code) ? shown : tickets.value.filter((x) => x.column === t.column).map((x) => x.code);
    const next = lane[lane.indexOf(t.code) + by];
    if (next) openTicket(next);
  }

  // Reads a document, or closes it when it is the one open, with the focus back on its row.
  function read(doc) {
    if (doc) documents.toggle(doc.path, { returnFocus: true });
  }

  // Wraps an action on the ticket so a covering document steps back first.
  const onTicket = (run) => async () => {
    if (toValue(cover)) {
      await documents.close();
      await nextTick();
    }
    run();
  };

  const actions = {
    next: () => step(1),
    previous: () => step(-1),
    spec: () => read(toValue(docs).find((d) => d.kind === 'spec')),
    document: (key) => read(toValue(docs)[Number(key) - 1]),
    edit: onTicket(() => description.value?.edit()),
    move: onTicket(() => fields.value?.openField('column')),
    assignee: onTicket(() => fields.value?.openField('assignee')),
    priority: onTicket(() => fields.value?.openField('priority')),
    labels: onTicket(() => fields.value?.openField('labels')),
    copyLink: () => copyLink(),
    copyPath: () => copyPath(),
    more: onTicket(() => menu.value?.open()),
  };

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !toValue(ticket)) return;
    if (isAnyOpen.value || document.querySelector('.dk-menu, .dk-pop') || isTyping(e.target)) return;
    const row = findRow('drawer', e);
    if (!row?.action || (row.write && !canWrite.value)) return;
    e.preventDefault();
    actions[row.action](e.key);
  }

  document.addEventListener('keydown', onKey);
  onScopeDispose(() => document.removeEventListener('keydown', onKey));
}
```

- [x] **Step 5: Run them, watch them pass:** same command → PASS (8 table tests, 11 drawer key tests).
- [x] **Step 6: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0. The modal now lists "In the ticket drawer"; the keys run once Task 6 mounts them.
- [x] **Step 7: Commit:** `git add -A web && git commit -m "feat(web): add the keys that work while the ticket drawer is open"`.

### Task 6: Wire the keys to the drawer

**Files:**
- Modify: `web/src/composables/useTicketFields.js`, `web/src/components/ticket/TicketMeta.vue`
- Modify: `web/src/composables/useBodyEditor.js`, `web/src/components/ticket/BodyEditor.vue`
- Modify: `web/src/components/ticket/TicketMenu.vue`, `web/src/components/document/DocSection.vue`, `web/src/components/ticket/ItemDetail.vue`
- Modify: `web/cspell.json`
- Test: `web/tests/useTicketFieldsOpen.test.js`

**Interfaces:**
- Consumes, from DEV-0049: in `ItemDetail.vue`, `const stack = useDrawerStack({ code: shownCode, open: documentOpen });` with `stack.cover: ComputedRef<boolean>`; the names taken from `useTicketPanel(...)` include `ticket: shown`, `docs` and `documents`; `useFocusTrap(() => drawer.value?.$el, () => !isAnyOpen.value);` ends the script before this task's additions; the Documents section renders `<DocSection v-for="d in docs" :key="d.path" :doc="d" />`; `DocSection.vue` takes the prop `doc: { kind: string, path: string }` and renders `div.dk-document-row` holding `Button.dk-document-toggle` (with `data-doc-path`, `aria-pressed`, the kind icon, `span.kind` and `span.file-name`) and `CopyButton.dk-document-copy`.
- Consumes: `useDrawerShortcuts({ ticket, docs, documents, cover, fields, description, menu, copyLink, copyPath })`; inside `useTicketFields`: `chipOf(field)`, `showPop(field, opener)`, `add(field)`; inside `useBodyEditor`: `area`, `editing`, `open()`, `focusText()`.
- Produces: `useTicketFields(...)` also returns `openField(field: 'column'|'assignee'|'priority'|'labels')`, exposed by `TicketMeta`; `useBodyEditor(...)` also returns `edit()`, exposed by `BodyEditor`; `DocSection` gains the prop `number: number`.

- [x] **Step 1: Write the failing test** `web/tests/useTicketFieldsOpen.test.js`:

```js
// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useSprints.js', () => ({
  useSprints: () => ({ sprints: { value: [] }, loadSprints: () => {} }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: () => {} }) }));

import { useTicketFields } from '@/composables/useTicketFields.js';

const ticket = (labels) => ({ code: 'DEV-0010', column: 'done', type: 'feature', priority: 'Medium', labels });

let scope;

// The drawer's chips as the fields composable finds them, by their data-f attribute.
function setup(labels) {
  document.body.innerHTML = `<div id="root"><button data-f="column">Done</button>${
    labels.length ? '<button data-f="labels">Labels</button>' : ''
  }<button data-f="add">Add</button></div>`;
  const els = { root: ref(document.getElementById('root')), late: ref(null), pop: ref(null) };
  return scope.run(() => useTicketFields(() => ticket(labels), { move() {}, setFields() {}, preview() {} }, els));
}

describe('opening a field from a drawer key', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.restoreAllMocks();
  });

  it('clicks the chip of a menu field', () => {
    const fields = setup([]);
    const click = vi.spyOn(document.querySelector('[data-f="column"]'), 'click');
    fields.openField('column');
    expect(click).toHaveBeenCalled();
  });

  it('opens the labels popover from the labels chip', () => {
    const fields = setup(['Quality-of-Life']);
    fields.openField('labels');
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-f="labels"]') });
  });

  it('opens the labels popover from Add while the ticket has no labels', () => {
    const fields = setup([]);
    fields.openField('labels');
    expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-f="add"]') });
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useTicketFieldsOpen.test.js` → FAIL (`fields.openField is not a function`).
- [x] **Step 3: `openField`.** In `web/src/composables/useTicketFields.js`, after `add`, add:

```js
  // A drawer key opens a field's editor as a click on its chip would. The labels open their popover from their chip,
  // or from Add while the ticket has none.
  function openField(field) {
    const chip = chipOf(field);
    chip?.scrollIntoView({ block: 'nearest' });
    if (field !== 'labels') chip?.click();
    else if (chip) showPop('labels', chip);
    else add('labels');
  }
```

and add `openField,` to the returned object after `add,`. In `web/src/components/ticket/TicketMeta.vue`, add `openField,` to the names taken from `useTicketFields(...)` and, after that call, `defineExpose({ openField });`.

- [x] **Step 4: Run it, watch it pass:** same command → PASS (3 tests).
- [x] **Step 5: `edit`.** In `web/src/composables/useBodyEditor.js`, after `close`, add:

```js
  // The description key: brings the description into view and opens its editor, or puts the cursor back in it.
  function edit() {
    area.value?.scrollIntoView({ block: 'nearest' });
    if (editing.value) focusText();
    else open();
  }
```

and add `edit,` to the returned object after `open,`. In `web/src/components/ticket/BodyEditor.vue`, add `edit,` to the names taken from `useBodyEditor(...)` and, after that call, `defineExpose({ edit });`.

- [x] **Step 6: Tooltips name their keys.** In `web/src/components/ticket/TicketMenu.vue`, give the trigger `Button` `title="More actions (.)"` and `aria-keyshortcuts="."`.
- [x] **Step 7: Rows show their number.** In `web/src/components/document/DocSection.vue`: add `import Kbd from '@/components/controls/Kbd.vue';`; add to the JSDoc `@property {number} number - Its place in the list, from 1; the first nine open with their number key.` and to `defineProps` `number: { type: Number, required: true },`; give the toggle `:aria-keyshortcuts="number <= 9 ? String(number) : undefined"`; after the file name span inside the toggle add `<Kbd v-if="number <= 9" class="dk-document-number" aria-hidden="true">{{ number }}</Kbd>`; and add to the styles:

```css
/* A row's number key shows while the row is hovered or focused, and never on a touch screen */
.dk-document-number {
  flex-shrink: 0;
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease);
}
.dk-document-row:hover .dk-document-number,
.dk-document-row:focus-within .dk-document-number {
  opacity: 1;
}
@media (hover: none) {
  .dk-document-number {
    display: none;
  }
}
```

- [x] **Step 8: Mount the keys.** In `web/src/components/ticket/ItemDetail.vue`: add `import { useDrawerShortcuts } from '@/composables/useDrawerShortcuts.js';`; add the template refs

```js
const fields = useTemplateRef('fields');
const description = useTemplateRef('description');
const menu = useTemplateRef('menu');
```

add `copyLink` and `copyPath` back to the names taken from `useTicketPanel(...)`; after `useFocusTrap(...)` add:

```js
useDrawerShortcuts({
  ticket: shown,
  docs,
  documents,
  cover: stack.cover,
  fields,
  description,
  menu,
  copyLink,
  copyPath,
});
```

In the template: `<TicketMeta ref="fields" ...>`, `<BodyEditor ref="description" ...>`, `<TicketMenu v-if="shown" ref="menu" ...>`; on the Read the spec button `title="Read the spec (R)"` and `aria-keyshortcuts="R"`; and the rows `<DocSection v-for="(d, i) in docs" :key="d.path" :doc="d" :number="i + 1" />`.

- [x] **Step 9: Spelling.** Add `"keyshortcuts"` to the `words` list in `web/cspell.json`.
- [x] **Step 10: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 11: Commit:** `git add -A web && git commit -m "feat(web): run the ticket drawer keys on its fields, description and menu"`.

### Testing

- [x] **Unit** · `web/tests/useShortcutTable.test.js`: the drawer rows, number keys, `y` against `Shift+Y`, the drawer group with write rows hidden. `web/tests/useDrawerShortcuts.test.js`: next and previous in the column and at its end, filtered fallback, spec and numbered documents, fields, description and menu, copies, write keys without write access, cover closes first, quiet while typing, with modifiers, with a dialog or a menu, while loading, cleanup. `web/tests/useTicketFieldsOpen.test.js`: menu chips, labels from their chip and from Add.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0.
- [x] **Verification** · Spec VP-3 and VP-1 (the drawer group): tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-3, VP-1)*

1. Build: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Start the server: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7749 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
3. In a playwright script under `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` (Chrome at `/usr/bin/google-chrome`, headless, clipboard permissions granted), add the init script `localStorage.removeItem('diskette.board.view')` so Sort is Manual, and open http://localhost:7749/board/DEV-0010 at 1440 × 900. Confirm the Done column order with `./diskette list column=done --json` (DEV-0009, DEV-0010, DEV-0002 first).
4. Press `j`: the drawer shows DEV-0002 and the address is `/board/DEV-0002`. Press `k`: DEV-0010 again.
5. Press `r`: the spec opens beside the ticket with focus on its heading. Press `r` again: it closes with focus on the Spec row. Press `2`: the plan opens. Press `1`: it swaps to the spec. Press `3`: nothing happens.
6. Press Escape: the spec closes and focus is on the Spec row. Press `e`: the description editor opens with the cursor in it. Press Escape: the editor closes (its own Escape handling discards the unchanged draft) and the drawer stays open. Press `m`: the Status menu opens with Done checked; Escape. Press `a`: the Assignee menu; Escape. Press `p`: the Priority menu with High checked (DEV-0010's priority); Escape. Press `l`: the labels popover opens with focus in "Add label"; Escape.
7. Press `y`: the clipboard holds `http://localhost:7749/board/DEV-0010`. Press Shift+Y: it holds `/storage/development/lioneil/diskette/docs/dev/done/DEV-0010/DEV-0010-ticket-sprints-plan-start-scope-changes-and-complete.md` (the `path` that `./diskette show DEV-0010 --json` prints, after the project folder). Press `.`: the More actions menu opens with focus on Copy link; Escape.
8. Quiet cases: press `l`, then `j` while the labels popover is open: nothing else opens; Escape. Press `e`, then type `j`: the letter goes into the editor and the drawer stays on DEV-0010; press Escape, then Discard in the "Discard your changes?" dialog. Press Alt+J: nothing happens.
9. Cover: at 900 px with the spec open, press `m`: the spec closes and the Status menu opens on the ticket.
10. Tooltips and hints: hover "Read the spec": its title is "Read the spec (R)"; hover "More actions": "More actions (.)". Hover the Plan row: its `.dk-document-number` reads `2` at full opacity; it is transparent when the row is neither hovered nor focused.
11. Modal (VP-1): press `?`: a second section "In the ticket drawer" lists 13 rows, J, K, R, 1 to 9, E, M, A, P, L, Y, Shift Y, ., Esc. Read-only: in a context whose `**/api/v1/meta` answers `can_write: false`, the section lists 8 rows without E, M, A, P, L, and pressing `m` in the drawer opens nothing.
12. Expect no page errors and no console errors.
13. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid)`.


---

## User Testing Guide

*Rehearsed 2026-11-01: driven end to end, 4 steps corrected.*
*Needs you: Setup step 2 (a browser with DevTools device mode), and Walkthrough step 12 (a second device on your network), optional.*

### Setup

1. With DEV-0049 merged, build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Use a Chromium browser with DevTools open, for device mode at 900 px.
3. In one terminal, serve this repo in the foreground: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7700`.

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. Open http://localhost:7700/board at 1440 px and press `?`. The list has two sections, "On the board" (Search tickets Ctrl P, Run a command Ctrl Shift P, Open settings Ctrl ,, Filter the board /, Clear the board filter Esc, New ticket c, Move between cards with the arrows, Move the focused card with Alt and the arrows, Open the focused ticket Enter, Close the ticket or a dialog Esc, Toggle the sidebar [, Show this list ?) and "In the ticket drawer" (J, K, R, 1 to 9, E, M, A, P, L, Y, Shift Y, ., Esc). Press Escape.
2. Press Ctrl+P, Ctrl+Shift+P and Ctrl+, in turn, closing each with Escape: the palette, the palette in command mode, Settings. Press `[` twice: the left sidebar (Board, Columns, Later) hides, then shows again.
3. Open http://localhost:7700/board/DEV-0033. The header shows the code, "Read the spec" (notebook icon), "More actions" and close; no copy link or copy file path buttons. Hover "Read the spec": "Read the spec (R)". Hover "More actions": "More actions (.)".
4. Click "Read the spec": the spec opens beside the ticket and the button looks pressed. Click it again: the spec closes.
5. Click "More actions": Copy link, Copy file path, Archive, Delete permanently. Pick Copy link and paste it somewhere: `http://localhost:7700/board/DEV-0033`. Open the menu again and pick Copy file path: the full path to DEV-0033's ticket file.
6. Open http://localhost:7700/board/DEV-0022: no "Read the spec" button.
7. With the sort control reading "Manual order" (the default), open DEV-0033 and press `j`: DEV-0036 opens. Press `k` twice: DEV-0033, then DEV-0032.
8. Open DEV-0010. Press `r`: the spec opens. Press `2`: the plan. Press `r`: the spec. Press `r` again: closed, with focus on the Spec row. Hover the Plan row: its number key `2` shows.
9. Press `e`, `m`, `a`, `p`, `l` in turn, pressing Escape after each: the description editor, the Status, Assignee and Priority menus, and the labels popover. Press `y` and Shift+Y and paste each somewhere: the link and the file path. Press `.`: the More actions menu.
10. Press `e`, type `j`: the letter goes into the editor and the drawer stays on DEV-0010. Press Escape: a "Discard your changes?" dialog appears. Choose Discard.
11. Switch the device toolbar to 900 px, open the spec and press `m`: the spec closes and the Status menu opens. Press Escape.
12. Optional, needs a second device: stop the server, run `cd /storage/development/lioneil/diskette && ./diskette serve --host <this machine's LAN address> --port 7700` (without `--allow-writes`), and open the address it prints on the other device. The ⋯ menu offers only Copy link and Copy file path; `m` does nothing; `?` lists neither `c`, Alt and the arrows, nor E, M, A, P, L.

### Cleanup

1. Press Ctrl+C in the server's terminal.
