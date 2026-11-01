# Show the menu tick at the right end of the row: Implementation Plan

**Code:** DEV-0059 · **Date:** 2026-11-02 · **Ticket:** [DEV-0059-ticket-show-the-menu-tick-at-the-right-end-of-the-row.md](DEV-0059-ticket-show-the-menu-tick-at-the-right-end-of-the-row.md) · **Spec:** [DEV-0059-spec-show-the-menu-tick-at-the-right-end-of-the-row.md](DEV-0059-spec-show-the-menu-tick-at-the-right-end-of-the-row.md)

**Estimate:** 2 points: 1 phase and 2 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** In a checkbox or radio dropdown menu, keep each row's leading glyph and show the chosen row's tick in a trailing column at the right end of the row, with the column empty on unchosen rows.

**Design:** Approved by the user on 2026-11-02 against the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0059/progress/mockup/index.html` (the "After" view): leading glyph slot 18 px wide (24 px for avatar rows), trailing tick column 15 px wide on every row of a checkbox or radio menu, menus without any glyph drop the leading slot, action menus unchanged. The mockup's "Board filters" menu with hints is a made-up example and is not built.

**Architecture:** Every menu on the board is a `DropMenu`, so the change is in `DropMenu.vue`: the lead slot holds only the glyph, a trailing `.tick` span holds `IconCheck` for the chosen row, and the scoped style sizes both. `useDropMenu` returns one new computed, `hasGlyph`, that tells the template whether any row of the menu has a glyph. No caller changes.

**Tech stack:** Vue 3.5 `<script setup>`, Vitest 5 with `// @vitest-environment happy-dom`, ESLint with the repo's local rules, Prettier, Stylelint, cspell. `@vue/test-utils` is not installed, so the component test mounts with `createApp` from `vue`.

## Global Constraints

- Written against the state after DEV-0058 is implemented: `DropMenu.vue` has no `.prio.highest` or `.prio.lowest` rules, `PriorityMark.vue` draws a Lucide icon per level, and the priorities are Critical, High, Medium, Low and Trivial. If `DropMenu.vue` still has the `.prio` overrides when this plan starts, stop: DEV-0058 is not merged.
- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion or spec reference in code, comments, test names or commit messages.
- Comments in plain words, with no em dash and no en dash. Vue code uses JSDoc 3 tags (`@typedef`, `@type`, `@param`, `@returns`) wherever the file already documents that way; `DropMenu.vue` uses plain `//` comments above `defineProps`, which stay.
- New CSS classes use whole words (`dk-avatar-row`, `tick`).
- Component scripts are wiring only (`local/no-littering`): imports, macros, composable calls, `computed`, `ref` and `useTemplateRef` declarations and data constants. A function in a component script may only be a one-expression argument passed straight to `computed` or a composable call, which is why `hasGlyph` lives in `useDropMenu.js`.
- A composable file `useX.js` exports exactly one function, `useX` (`local/composable-shape`). A `dk-*` class is written in one component's template only (`local/no-shared-class`).
- `web/src/styles/imago-components.css` is a verbatim Gesso copy and stays untouched; the new styles go in `DropMenu.vue`'s scoped style.
- At the end of every task: `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` exits 0. Run `npm run format` first when Prettier reports the edited files.
- Browser checks by an agent use headless Chrome through `playwright-core` installed in `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw` (CommonJS scripts: `const { chromium } = require('playwright-core')`, `chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })`) against `./diskette serve --port 7749` started in the background after `make build`, its PID written to `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid` and stopped with `kill` afterwards. The User Testing Guide for the human runs the server in the foreground and stops it with Ctrl+C.

## Code grounding

- Modify: `web/src/composables/useDropMenu.js:1,11-100`: import `computed`, add `hasGlyph`, return it. The file's other behavior (`rows()` finds rows by `.mi`, `show`, `keydown`, `triggerKeydown`) stays.
- Modify: `web/src/components/controls/DropMenu.vue`: the template's row (lines 48 to 69 before DEV-0058), the script's destructuring of `useDropMenu` (line 27), the header comment (lines 10 to 16) and the scoped style (the `.dk-lead` rules at lines 80 to 89).
- Create: `web/tests/DropMenu.test.js`: the component test for the new markup.
- Read, not changed: the callers `web/src/components/ticket/FieldChip.vue`, `TicketMeta.vue`, `TicketLinks.vue`, `TicketMenu.vue` and `web/src/components/board/NewTicketModal.vue`, `FilterPopover.vue`, `SortControl.vue`, which pass `items` and `role` and need no change.
- Read, not changed: `web/src/styles/imago-components.css:304-310` (Gesso's `.mi`, `.check`, `.lbl`, `.chev`).

## Confidence

- Where the rule goes: one component, because every menu is a `DropMenu` (grep for `DropMenu` finds seven callers and no other menu markup). Rejected: a change per caller, which would repeat the layout seven times.
- Where the styles go: `DropMenu.vue`'s scoped style, the way the existing `.dk-lead` and `.dk-actions` rules are written there. The new widths override Gesso's `.mi .check` (15 px) with the more specific `.dk-menu:not(.dk-actions) .mi .check`, so the Gesso copy stays verbatim.
- The lead slot keeps the `check` class: renaming it would restyle action menus, which must stay unchanged (Gesso gives `.check` its accent color, and `.dk-actions .check:empty` already hides empty slots).
- Test method: no component test exists in this repo and `@vue/test-utils` is not a dependency, so the test mounts `DropMenu` with `createApp` and `h`, opens it through its exposed `show(el)` and reads `document.body`. The Teleport to `body` and the `FadeTransition` render synchronously in happy-dom after one `nextTick`. Rejected: adding `@vue/test-utils` for one test file.
- `hasGlyph` in the composable: `local/no-littering` (`web/eslint/rules/no-littering.js`, `checkFunction`) reports an arrow function inside the `computed` argument, and `items.some((it) => ...)` is one. `useDropMenu` already receives `props`, so it can hold the computed; `local/composable-shape` keeps its single export.

Confidence is high on each piece.

---

## Phase 1: The tick at the right end of the row

A slice that ships alone: every checkbox and radio menu on the board keeps its glyph on the chosen row and shows the tick in a trailing column. Testable alone with the component test and a headless browser pass over the real menus.

### Task 1: The row markup, the glyph check and the component test

**Files:**
- Modify: `web/src/composables/useDropMenu.js`
- Modify: `web/src/components/controls/DropMenu.vue` (template, script destructuring, header comment)
- Test: `web/tests/DropMenu.test.js`

**Interfaces:**
- Consumes: `useDropMenu(props, onPick, panel, onStep)` where `props` is `{ items: Array, role: string, keepOpen: boolean, name: string }`; each item is `{ key, label, checked, handle?, nobody?, type?, prio?, dot?, icon?, danger?, role? }`.
- Produces: `useDropMenu(...)` returns `{ open, pos, show, hide, toggle, pick, keydown, triggerKeydown, hasGlyph }` where `hasGlyph` is `ComputedRef<boolean>`, true when any item has a `handle`, `nobody`, `type`, `prio`, `dot` or `icon`. `DropMenu` exposes `{ show(el: HTMLElement, opener?: HTMLElement): Promise<void>, hide(): void }`, as today.

- [ ] **Step 1: Write the failing test.** Create `web/tests/DropMenu.test.js`:

```js
// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import DropMenu from '@/components/controls/DropMenu.vue';

let app;

// Mounts a DropMenu with the given props, opens it under a button and returns its rows.
async function openMenu(props) {
  const host = document.createElement('div');
  const trigger = document.createElement('button');
  document.body.append(host, trigger);
  const menu = ref(null);
  app = createApp({ render: () => h(DropMenu, { ref: menu, ...props }) });
  app.mount(host);
  await menu.value.show(trigger);
  await nextTick();
  return [...document.querySelectorAll('.menu-panel .mi')];
}

const lead = (row) => row.querySelector('.check');
const tick = (row) => row.querySelector('.tick');

afterEach(() => {
  app.unmount();
  document.body.innerHTML = '';
});

const typeItems = [
  { key: 'feature', label: 'Feature', type: 'feature', checked: false },
  { key: 'task', label: 'Task', type: 'task', checked: true },
  { key: 'bug', label: 'Bug', type: 'bug', checked: false },
];

describe('a menu of choices whose rows have a glyph', () => {
  it('keeps the glyph in the leading slot of the chosen row', async () => {
    const rows = await openMenu({ items: typeItems, role: 'menuitemradio' });
    expect(lead(rows[1]).querySelector('.dk-type')).not.toBeNull();
    expect(lead(rows[1]).querySelector('svg.i')).not.toBeNull();
    expect(lead(rows[0]).querySelector('.dk-type')).not.toBeNull();
  });

  it('shows the tick in a trailing span, on the chosen row only', async () => {
    const rows = await openMenu({ items: typeItems, role: 'menuitemradio' });
    expect(rows.every((row) => tick(row))).toBe(true);
    expect(tick(rows[1]).querySelector('svg')).not.toBeNull();
    expect(tick(rows[0]).children).toHaveLength(0);
    expect(tick(rows[2]).children).toHaveLength(0);
    expect(lead(rows[1]).querySelectorAll('svg')).toHaveLength(1);
  });

  it('draws the label, then the tick, as the last child of the row', async () => {
    const rows = await openMenu({ items: typeItems, role: 'menuitemradio' });
    const names = [...rows[1].children].map((child) => child.className.split(' ')[0]);
    expect(names).toEqual(['check', 'lbl', 'tick']);
  });

  it('keeps aria-checked as the state and hides the tick from screen readers', async () => {
    const rows = await openMenu({ items: typeItems, role: 'menuitemradio' });
    expect(rows.map((row) => row.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(tick(rows[1]).getAttribute('aria-hidden')).toBe('true');
  });

  it('marks a row with an avatar so it gets the wider slot', async () => {
    const items = [
      { key: '', label: 'Unassigned', nobody: true, checked: true },
      { key: 'lioneil', label: 'lioneil', handle: 'lioneil', checked: false },
    ];
    const rows = await openMenu({ items, role: 'menuitemradio' });
    expect(rows.every((row) => row.classList.contains('dk-avatar-row'))).toBe(true);
    expect(lead(rows[0]).querySelector('.avatar')).not.toBeNull();
    expect(tick(rows[0]).querySelector('svg')).not.toBeNull();
  });
});

describe('a menu of choices whose rows have no glyph', () => {
  const sortItems = [
    { key: 'manual', label: 'Manual order', checked: false },
    { key: 'priority', label: 'Priority', checked: true },
  ];

  it('drops the leading slot and keeps the tick column', async () => {
    const rows = await openMenu({ items: sortItems, role: 'menuitemradio' });
    expect(rows.some((row) => lead(row))).toBe(false);
    expect(tick(rows[1]).querySelector('svg')).not.toBeNull();
    expect(tick(rows[0]).children).toHaveLength(0);
  });
});

describe('a menu of actions', () => {
  const actions = [
    { key: 'link', label: 'Copy link', glyph: 'link' },
    { key: 'trash', label: 'Delete permanently', glyph: 'trash-2', danger: true },
  ];

  it('keeps the leading slot, with no tick and no aria-checked', async () => {
    const rows = await openMenu({ items: actions, role: 'menuitem' });
    expect(rows.every((row) => lead(row))).toBe(true);
    expect(rows.some((row) => tick(row))).toBe(false);
    expect(rows.some((row) => row.hasAttribute('aria-checked'))).toBe(false);
    expect(rows.map((row) => row.getAttribute('role'))).toEqual(['menuitem', 'menuitem']);
  });
});
```

- [ ] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/DropMenu.test.js` → FAIL: the trailing-span, label-then-tick and avatar-row tests fail (`expected [ 'check', 'lbl' ] to deeply equal [ 'check', 'lbl', 'tick' ]`, `expected false to be true`), the glyph test fails because the lead slot of the chosen row holds the tick in place of the glyph, and the no-glyph test fails on a leading `.check` span. The action-menu test passes, since that menu does not change.
- [ ] **Step 3: Minimal implementation, the composable.** In `web/src/composables/useDropMenu.js`, change the import on line 1 to include `computed`:

```js
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
```

Add `hasGlyph` after the `pos` ref, with a comment above it:

```js
  // Whether any row has a glyph for the leading slot. A menu with none drops the slot, so its labels start at the edge.
  const hasGlyph = computed(() =>
    props.items.some((it) => it.handle || it.nobody || it.type || it.prio || it.dot || it.icon),
  );
```

Add it to the return on the last line of the function:

```js
  return { open, pos, show, hide: () => close(false), toggle, pick, keydown, triggerKeydown, hasGlyph };
```

- [ ] **Step 4: Minimal implementation, the component.** In `web/src/components/controls/DropMenu.vue`:

(a) Destructure the new value from `useDropMenu`:

```js
const { open, pos, show, hide, toggle, pick, keydown, triggerKeydown, hasGlyph } = useDropMenu(
```

(b) Replace the header comment (the block above `defineProps`) with:

```js
// A menu that opens under its trigger. Items are { key, label, checked, handle?, type?, prio?, dot?, icon?, danger?,
// role? }. A row leads with one glyph that stays whether or not the item is chosen: a handle gives that person's avatar, a
// type its glyph, a prio (a lowercase priority) its icon, a dot (a color) a status dot, an icon the icon component, and the
// lead slot draws any other from the item's glyph key. A menu whose rows have no glyph has no leading slot. The chosen
// item of a checkbox or radio menu shows a tick in a column at the right end of the row, after the label.
// danger paints the row in the error color. role overrides the menu's role for one row. show(el, opener) opens the menu without its trigger and hide closes it. A radio menu steps its choice from
// the closed trigger, which binds keys to its keydown: step is emitted with the new key, and name is what a screen reader
// hears before the new label.
```

(c) Replace the `<button>` element in the template with:

```html
        <button
          v-for="(it, i) in items"
          :key="it.key"
          :class="['mi', { 'dk-avatar-row': it.handle || it.nobody, 'dk-danger': it.danger }]"
          type="button"
          :role="it.role || role"
          :aria-checked="(it.role || role) === 'menuitem' ? undefined : it.checked"
          tabindex="-1"
          @click="pick(i)"
        >
          <span v-if="role === 'menuitem' || hasGlyph" class="check">
            <Avatar v-if="it.handle" :handle="it.handle" />
            <Avatar v-else-if="it.nobody" nobody title="Unassigned" />
            <TypeGlyph v-else-if="it.type" :type="it.type" />
            <PriorityMark v-else-if="it.prio" :level="it.prio" />
            <span v-else-if="it.dot" class="status-dot" :style="{ '--dot': it.dot }" aria-hidden="true"></span>
            <component :is="it.icon" v-else-if="it.icon" />
            <slot v-else name="lead" :item="it" />
          </span>
          <span class="lbl">{{ it.label }}</span>
          <span v-if="(it.role || role) !== 'menuitem'" class="tick" aria-hidden="true">
            <IconCheck v-if="it.checked" />
          </span>
        </button>
```

(d) Leave the scoped style as it is in this task; Task 2 replaces the `.dk-lead` rules (the old `.dk-lead` class name is gone from the template, so those rules match nothing until then).

- [ ] **Step 5: Run it, watch it pass.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/DropMenu.test.js` → PASS, 7 tests.
- [ ] **Step 6: Run the checks.** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → lint exits 0 (ESLint, Prettier, Stylelint and cspell print no warnings), Vitest reports one more test file and 7 more tests than before the change with 0 failed, and the build ends with the compressed asset sizes and exit code 0.
- [ ] **Step 7: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/useDropMenu.js web/src/components/controls/DropMenu.vue web/tests/DropMenu.test.js && git commit -m "feat(web): show the menu tick at the right end of the row"`

### Task 2: The glyph slot and tick column styles

**Files:**
- Modify: `web/src/components/controls/DropMenu.vue` (scoped style)

**Interfaces:**
- Consumes: the markup from Task 1: a row `.mi` (with `.dk-avatar-row` for avatar rows) holding `.check`, `.lbl` and `.tick`, inside a panel `.dk-menu` that also has `.dk-actions` for an action menu. Gesso gives `.mi` `display: flex; gap: 8px`, `.mi .check` `width: 15px; display: inline-flex; color: var(--accent); flex-shrink: 0`, and `.mi .lbl` `flex: 1`.
- Produces: no new interface; the layout the mockup specifies.

- [ ] **Step 1: Write the failing check.** The styles have no unit test (jsdom-class environments compute no layout), so the failing check is the headless one: with Task 1 merged and the board built, the menu rows have no widths yet. Run the build and start the server: `cd /storage/development/lioneil/diskette && make build && ./diskette serve --port 7749 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`. Then run, from `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/`, a script `tick-layout.js`:

```js
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:7749/board/DEV-0010');
  await page.click('[data-f="assignee"]');
  const measure = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.menu-panel .mi')];
    const box = (el) => Math.round(el.getBoundingClientRect().width);
    return {
      leadWidths: rows.map((row) => box(row.querySelector('.check'))),
      tickWidths: rows.map((row) => box(row.querySelector('.tick'))),
      labelLefts: rows.map((row) => Math.round(row.querySelector('.lbl').getBoundingClientRect().left)),
    };
  });
  console.log(JSON.stringify(measure));
  await browser.close();
})();
```

`node tick-layout.js` → before this task it prints `{"leadWidths":[15,15],...}`, with tick widths that differ between the empty row and the chosen row, instead of the layout in Step 4.
- [ ] **Step 2: Run it, watch it fail.** The output differs from `{"leadWidths":[24,24],"tickWidths":[15,15],"labelLefts":[<n>,<n>]}`: the lead widths are Gesso's 15 px and the tick spans have no fixed width.
- [ ] **Step 3: Minimal implementation.** In `DropMenu.vue`'s `<style scoped>`, replace the rules from the comment `/* A row with a leading avatar shows the tick in the avatar's place when it is chosen */` through the `.dk-menu .mi.dk-lead { gap: 10px; }` rule (the two `.dk-lead` rules) with the following, and keep every other rule in the block (`.dk-menu .mi .avatar`, `.dk-menu .mi .check`, `.dk-danger`, `.dk-menu`, `.dk-actions .check:empty`, `.dk-entering`, `.dk-leaving`):

```css
/* The leading slot of a menu of choices is as wide on every row, so the labels line up. A menu of actions keeps Gesso's width. */
.dk-menu:not(.dk-actions) .mi .check {
  width: 18px;
}
/* An avatar needs a larger slot and a wider gap than a glyph */
.dk-menu .mi.dk-avatar-row {
  gap: 10px;
}
.dk-menu .mi.dk-avatar-row .check {
  width: 24px;
  height: 24px;
}
/* The tick column ends every row of a menu of choices and is empty on a row that is not chosen */
.dk-menu .mi .tick {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--accent);
}
```

- [ ] **Step 4: Run it, watch it pass.** Rebuild with `cd /storage/development/lioneil/diskette && make build`, restart the server as in Step 1 (kill the old PID first), and run `node tick-layout.js` → `{"leadWidths":[24,24],"tickWidths":[15,15],"labelLefts":[<n>,<n>]}` with the two label lefts equal. Run `grep -rn "dk-lead" /storage/development/lioneil/diskette/web/src` → no output.
- [ ] **Step 5: Run the checks.** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → exits 0; Vitest reports 0 failed.
- [ ] **Step 6: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/components/controls/DropMenu.vue && git commit -m "feat(web): size the glyph slot and the tick column of a menu row"`

### Testing

- [ ] **Unit** · `web/tests/DropMenu.test.js`: the glyph stays in the lead slot of the chosen row; a trailing `.tick` span holds the check only on the chosen row and is empty elsewhere; the row's children are `check`, `lbl`, `tick` in that order; `aria-checked` reads `false`, `true`, `false` and the tick is `aria-hidden`; avatar rows carry `dk-avatar-row`; a menu with no glyph has no `.check`; an action menu keeps its lead slot with no tick and no `aria-checked`.
- [ ] **Feature** · N/A: the repo has no end-to-end suite. The headless Manual below drives the real menus.
- [ ] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5: tick only after Verified when holds for each (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Build and serve: `cd /storage/development/lioneil/diskette && make build && ./diskette serve --port 7749 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
2. In a playwright script under `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` (Chrome at `/usr/bin/google-chrome`, headless), open http://localhost:7749/board/DEV-0010 at 1440 × 900 in the light theme.
3. Click the Priority chip (`[data-f="priority"]`). Expect five rows (Critical, High, Medium, Low, Trivial) each with its priority icon in the leading slot, the High row's `.tick` holding an SVG, the other four `.tick` spans empty, and all five `.lbl` left offsets equal.
4. Press Escape. Click the Type chip (`[data-f="type"]`): the Feature row (DEV-0010 is a feature) keeps its glyph and shows the tick at the right end. Click the Column chip (`[data-f="column"]`): the Done row keeps its status dot and shows the tick. Click the Assignee chip (`[data-f="assignee"]`): the rows are `lioneil` and `Unassigned`, each with a 24 px slot holding an avatar, and the chosen row's tick at the right end.
5. Press Escape. Open the board at http://localhost:7749/board, click the Sort control: its rows have no `.check` element, the chosen row shows the tick, and the unchosen rows' `.tick` spans are empty. Open each board filter menu (Assignee, Priority, Label, Sprint): each follows the same layout, with a leading slot only where its rows have a glyph.
6. Press Escape. Open DEV-0010 and click More actions: Copy link, Copy file path, Archive, Delete permanently, each with its icon in a 15 px slot and no `.tick`. Expect no `aria-checked` on any of them.
7. Click New ticket, open its Type, Priority, Lane, Assignee and Sprint menus: each follows the rule. Close the modal. In the Links section of DEV-0010, click the add button and open the kind menu: no leading slot, the tick at the right end of the chosen kind.
8. Switch the theme to dark (set `document.documentElement.dataset.theme = 'dark'` in the script) and repeat steps 3 and 5. Resize to 390 × 844 and repeat step 3: `document.documentElement.scrollWidth` equals `window.innerWidth` and each menu panel's bounding box is inside the viewport.
9. Read the tick's color: `getComputedStyle(document.querySelector('.menu-panel .tick')).color` equals the value `--accent` resolves to in the current theme.
10. Expect no page errors and no console errors in any step.
11. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid)`.

---

## User Testing Guide

*Rehearsal pending: a subagent drives this guide end to end before it is handed over, and this line then records the date and the number of steps corrected.*
*Needs you: nothing, or a second device on your network for Walkthrough step 9 (optional).*

### Setup

1. With DEV-0058 merged, build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. In one terminal, serve this repo in the foreground: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7700`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Open http://localhost:7700/board/DEV-0010 at full width. Click the Priority chip in the drawer: the High row has its priority icon at the left and a tick at the right end of the row, and the other rows have an icon and no tick. All five labels start at the same left edge.
2. Press Escape. Click the Type chip: Feature keeps its glyph and shows the tick at the right end. Click the Status chip (Column): Done keeps its colored dot and shows the tick at the right end.
3. Press Escape. Click the Assignee chip: `lioneil` and `Unassigned` each keep their avatar in the left slot. Pick `lioneil`: the menu closes, the chip shows the avatar, and reopening the menu shows the tick at the right end of the `lioneil` row with its avatar still at the left. Pick `Unassigned` to restore the ticket.
4. Press Escape. Click More actions: Copy link, Copy file path, Archive and Delete permanently keep their icons at the left and show no tick. Press Escape.
5. Open http://localhost:7700/board. Click the Sort control: the rows have no leading slot, the chosen row shows a tick at the right end. Pick another order and reopen it: the tick moved with the choice. Pick Manual order again.
6. Click the board's Assignee, Priority, Label and Sprint filters in turn: ticking a value adds its tick at the right end of the row and the menu stays open (a filter is a checkbox menu). Clear the filters.
7. Click New ticket and open its Type, Priority, Lane, Assignee and Sprint menus: the same layout in each. Close the modal with Escape.
8. In DEV-0010's Links section, click the add button and open the kind menu: no leading slot, the tick at the right end of the chosen kind. Switch Settings, Appearance to dark and repeat step 1: the tick is the accent color and is readable against the menu panel and the hovered row. Narrow the window to 390 px (DevTools device mode) and repeat step 1: the menu stays inside the window and the page has no sideways scroll.
9. Optional, needs a second device: stop the server with Ctrl+C, run `cd /storage/development/lioneil/diskette && ./diskette serve --host <this machine's LAN address> --port 7700` (without `--allow-writes`), and open the address it prints on the other device. The drawer shows no field menus, and the Sort control and board filters show the new layout.

### Cleanup

1. Press Ctrl+C in the server's terminal.
