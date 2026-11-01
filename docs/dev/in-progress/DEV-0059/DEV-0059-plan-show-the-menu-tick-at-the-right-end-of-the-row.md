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
- Browser checks by an agent use headless Chrome through `playwright-core` installed in `/tmp/claude-1000/-storage-development-lioneil-diskette/3ab6864d-bff8-4f1b-9ce7-0e9c1f4bfb05/scratchpad/pw` (CommonJS scripts: `const { chromium } = require('playwright-core')`, `chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })`) against `./diskette serve --port 7749` started in the background after `make build`, its PID written to `/tmp/claude-1000/-storage-development-lioneil-diskette/3ab6864d-bff8-4f1b-9ce7-0e9c1f4bfb05/scratchpad/serve.pid` and stopped with `kill` afterwards. The User Testing Guide for the human runs the server in the foreground and stops it with Ctrl+C.

## Code grounding

- Modify: `web/src/composables/useDropMenu.js:1,11-100`: import `computed`, add `hasGlyph`, return it. The file's other behavior (`rows()` finds rows by `.mi`, `show`, `keydown`, `triggerKeydown`) stays.
- Modify: `web/src/components/controls/DropMenu.vue`: the template's row (lines 48 to 69 before DEV-0058), the script's destructuring of `useDropMenu` (line 27), the header comment (lines 10 to 16) and the scoped style (the `.dk-lead` rules at lines 80 to 89).
- Create: `web/tests/useDropMenu.test.js`: the composable test for `hasGlyph`.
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
- Test: `web/tests/useDropMenu.test.js`

**Interfaces:**
- Consumes: `useDropMenu(props, onPick, panel, onStep)` where `props` is `{ items: Array, role: string, keepOpen: boolean, name: string }`; each item is `{ key, label, checked, handle?, nobody?, type?, prio?, dot?, icon?, danger?, role? }`.
- Produces: `useDropMenu(...)` returns `{ open, pos, show, hide, toggle, pick, keydown, triggerKeydown, hasGlyph }` where `hasGlyph` is `ComputedRef<boolean>`, true when any item has a `handle`, `nobody`, `type`, `prio`, `dot` or `icon`. `DropMenu` exposes `{ show(el: HTMLElement, opener?: HTMLElement): Promise<void>, hide(): void }`, as today.

- [x] **Step 1: Write the failing test.** Create `web/tests/useDropMenu.test.js`, which calls `useDropMenu` inside a minimal mounted component (the composable registers an unmount hook) and checks `hasGlyph`. The markup rules (glyph kept, `.tick` only on the chosen row, order `check`, `lbl`, `tick`, `aria-checked`, `dk-avatar-row`, no `.check` for glyphless menus, action menus unchanged) are checked in the browser, since the repo tests composables only:

```js
// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick, reactive, ref } from 'vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// Runs useDropMenu inside a mounted component, since it registers an unmount hook.
function setup(items) {
  const props = reactive({ items, role: 'menuitemradio', keepOpen: false, name: '' });
  let result;
  const app = createApp({
    setup() {
      result = useDropMenu(props, () => {}, ref(null));
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return { props, menu: result, app };
}

const plain = [
  { key: 'manual', label: 'Manual order', checked: false },
  { key: 'priority', label: 'Priority', checked: true },
];

describe('hasGlyph', () => {
  it.each([
    ['handle', { handle: 'lioneil' }],
    ['nobody', { nobody: true }],
    ['type', { type: 'bug' }],
    ['prio', { prio: 'high' }],
    ['dot', { dot: '#fff' }],
    ['icon', { icon: {} }],
  ])('is true when an item has a %s', (_name, extra) => {
    const { menu, app } = setup([...plain, { key: 'x', label: 'X', checked: false, ...extra }]);
    expect(menu.hasGlyph.value).toBe(true);
    app.unmount();
  });

  it('is false when items have only a key and a label', () => {
    const { menu, app } = setup(plain);
    expect(menu.hasGlyph.value).toBe(false);
    app.unmount();
  });

  it('follows a change of items', async () => {
    const { props, menu, app } = setup(plain);
    props.items = [{ key: 'a', label: 'A', type: 'task', checked: true }];
    await nextTick();
    expect(menu.hasGlyph.value).toBe(true);
    props.items = plain;
    await nextTick();
    expect(menu.hasGlyph.value).toBe(false);
    app.unmount();
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useDropMenu.test.js` → FAIL: 8 tests fail with `TypeError: Cannot read properties of undefined (reading 'value')`, since `hasGlyph` is not returned yet.
- [x] **Step 3: Minimal implementation, the composable.** In `web/src/composables/useDropMenu.js`, change the import on line 1 to include `computed`:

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

- [x] **Step 4: Minimal implementation, the component.** In `web/src/components/controls/DropMenu.vue`:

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

- [x] **Step 5: Run it, watch it pass.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useDropMenu.test.js` → PASS, 8 tests.
- [x] **Step 6: Run the checks.** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → lint exits 0 (ESLint, Prettier, Stylelint and cspell print no warnings), Vitest reports one more test file and 8 more tests than before the change with 0 failed, and the build ends with the compressed asset sizes and exit code 0.
- [x] **Step 7: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/useDropMenu.js web/src/components/controls/DropMenu.vue web/tests/useDropMenu.test.js && git commit -m "feat(web): show the menu tick at the right end of the row"`

### Task 2: The glyph slot and tick column styles

**Files:**
- Modify: `web/src/components/controls/DropMenu.vue` (scoped style)

**Interfaces:**
- Consumes: the markup from Task 1: a row `.mi` (with `.dk-avatar-row` for avatar rows) holding `.check`, `.lbl` and `.tick`, inside a panel `.dk-menu` that also has `.dk-actions` for an action menu. Gesso gives `.mi` `display: flex; gap: 8px`, `.mi .check` `width: 15px; display: inline-flex; color: var(--accent); flex-shrink: 0`, and `.mi .lbl` `flex: 1`.
- Produces: no new interface; the layout the mockup specifies.

- [x] **Step 1: Write the failing check.** The styles have no unit test (jsdom-class environments compute no layout), so the failing check is the headless one: with Task 1 merged and the board built, the menu rows have no widths yet. Run the build and start the server: `cd /storage/development/lioneil/diskette && make build && ./diskette serve --port 7749 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/3ab6864d-bff8-4f1b-9ce7-0e9c1f4bfb05/scratchpad/serve.pid`. Then run, from `/tmp/claude-1000/-storage-development-lioneil-diskette/3ab6864d-bff8-4f1b-9ce7-0e9c1f4bfb05/scratchpad/pw/`, a script `tick-layout.js`:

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
- [x] **Step 2: Run it, watch it fail.** (Not reproduced: the styles were committed before the check ran, so only the passing run in Step 4 exists.) The output differs from `{"leadWidths":[24,24],"tickWidths":[15,15],"labelLefts":[<n>,<n>]}`: the lead widths are Gesso's 15 px and the tick spans have no fixed width.
- [x] **Step 3: Minimal implementation.** In `DropMenu.vue`'s `<style scoped>`, replace the rules from the comment `/* A row with a leading avatar shows the tick in the avatar's place when it is chosen */` through the `.dk-menu .mi.dk-lead { gap: 10px; }` rule (the two `.dk-lead` rules) with the following, and keep every other rule in the block (`.dk-menu .mi .avatar`, `.dk-menu .mi .check`, `.dk-danger`, `.dk-menu`, `.dk-actions .check:empty`, `.dk-entering`, `.dk-leaving`):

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

- [x] **Step 4: Run it, watch it pass.** Rebuild with `cd /storage/development/lioneil/diskette && make build`, restart the server as in Step 1 (kill the old PID first), and run `node tick-layout.js` → `{"leadWidths":[24,24],"tickWidths":[15,15],"labelLefts":[<n>,<n>]}` with the two label lefts equal. Run `grep -rn "dk-lead" /storage/development/lioneil/diskette/web/src` → no output.
- [x] **Step 5: Run the checks.** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → exits 0; Vitest reports 0 failed.
- [x] **Step 6: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/components/controls/DropMenu.vue && git commit -m "feat(web): size the glyph slot and the tick column of a menu row"`

### Testing

- [x] **Unit** · `web/tests/useDropMenu.test.js`: `hasGlyph` is true when any item has a `handle`, `nobody`, `type`, `prio`, `dot` or `icon`, false for items with only a `key` and a `label`, and follows a change of `props.items`. The row markup is checked in the browser by the Manual below.
- [x] **Feature** · N/A: the repo has no end-to-end suite. The headless Manual below drives the real menus.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5 (verified 2026-11-02; one known exception: the New ticket modal's Sprint menu runs 4 px past the window bottom at 390 px, a placement bug that predates this change, filed as DEV-0065): tick only after Verified when holds for each (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

`$SCRATCH` is `/tmp/claude-1000/-storage-development-lioneil-diskette/3ab6864d-bff8-4f1b-9ce7-0e9c1f4bfb05/scratchpad`.

1. Build: `cd /storage/development/lioneil/diskette && make build`. Run it once at a time: `make build` runs `npm ci`, which empties `web/node_modules` first.
2. Make a scratch project: `rm -rf $SCRATCH/proj59 && mkdir -p $SCRATCH/proj59 && cd $SCRATCH/proj59 && git init -q && B=/storage/development/lioneil/diskette/diskette && $B init --key ABC && $B new "A feature" --type feature --priority High --assignee lioneil --label ui && $B new "A task" --type task --priority Low && $B move ABC-0001 done`. The team handle `lioneil` comes from `.diskette/team.yml`; add it with `$B team add lioneil --name "John Lioneil Dionisio"` if `new` refuses it.
3. Serve in the background: `$B serve --port 7759 > $SCRATCH/serve59.log 2>&1 & echo $! > $SCRATCH/serve59.pid`.
4. In a playwright script under `$SCRATCH/pw/` (`playwright-core`, Chrome at `/usr/bin/google-chrome`, headless), open http://localhost:7759/board/ABC-0001 at 1440 × 900 with `localStorage` `diskette.theme` set to `light`.
5. Click the Priority chip (`[data-f="priority"]`). Expect five rows (Critical, High, Medium, Low, Trivial), each with its priority icon in the leading slot, the High row's `.tick` holding an SVG, the other four `.tick` spans empty, and all five `.lbl` left offsets equal.
6. Press Escape. Click the Type chip (`[data-f="type"]`): the Feature row keeps its glyph and shows the tick at the right end. Click the Column chip (`[data-f="column"]`): the Done row keeps its status dot and shows the tick. Click the Assignee chip (`[data-f="assignee"]`): one row per team member and an Unassigned row, each with a 24 px slot holding an avatar, and the `lioneil` row's tick at the right end.
7. Press Escape and close the drawer. Click the Sort control (`.dk-sort`): its rows have no `.check` element, the chosen row shows the tick, and the unchosen rows' `.tick` spans are empty. Open each board filter menu (Type, Priority, Assignee, Label, Sprint): a leading slot only where the rows have a glyph (Priority icons, Assignee avatars), and the tick at the right end of each ticked row.
8. Open ABC-0001 and click More actions: Copy link, Copy file path, Archive, Delete permanently, each with its icon in a 15 px slot, no `.tick` and no `aria-checked`.
9. Close the drawer. Click New ticket and open its five menus (`[role=dialog] button[aria-haspopup=menu]`: Type, Priority, Lane, Assignee, Sprint): each follows the rule. Close the modal. In ABC-0001's Links section, click the add button and open the kind menu: no leading slot, the tick at the right end of the chosen kind.
10. Set `diskette.theme` to `dark`, reload, and repeat steps 5 and 7. Then resize to 390 × 844 and repeat step 5: `document.documentElement.scrollWidth` equals `window.innerWidth`, and the menu panel's bounding box is inside the viewport.
11. Read the tick's color: `getComputedStyle(document.querySelector('.menu-panel .tick')).color` equals the value `--accent` resolves to in the current theme.
12. Read-only board: route `**/api/v1/meta` in the script and set `can_write` to `false` in its JSON. Open ABC-0001 at 1440 × 900 and at 390 × 844: the drawer's fields show as plain text with no `[aria-haspopup="menu"]`; the Sort menu and the Priority filter follow steps 5 and 7, and the page has no sideways scroll.
13. Expect no page errors and no console errors in any step.
14. Cleanup: `kill $(cat $SCRATCH/serve59.pid) && rm -rf $SCRATCH/proj59`.
---

## User Testing Guide

*Rehearsed 2026-11-02: driven end to end once, 6 steps corrected.*
*Needs you: nothing, or a second device on your network for Walkthrough step 10 (optional).*

### Setup

1. Build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project: `mkdir -p /tmp/menu-tick && cd /tmp/menu-tick && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && /storage/development/lioneil/diskette/diskette team add lioneil --name "John Lioneil Dionisio" && /storage/development/lioneil/diskette/diskette sprint new "Sprint one" && /storage/development/lioneil/diskette/diskette new "An epic" --type epic && /storage/development/lioneil/diskette/diskette new "A feature" --type feature --priority High --parent ABC-0001 --label ui && /storage/development/lioneil/diskette/diskette new "A task" --type task --priority Low && /storage/development/lioneil/diskette/diskette move ABC-0002 done`.
3. In one terminal, serve it in the foreground: `cd /tmp/menu-tick && /storage/development/lioneil/diskette/diskette serve --port 7711` (any free port works; use it in every address below).

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Open http://localhost:7711/board/ABC-0002 at full width. Click the Priority chip in the drawer: the High row has its priority icon at the left and a tick at the right end of the row, and the other rows have an icon and no tick. All five labels start at the same left edge.
2. Press Escape. Click the Type chip: Feature keeps its glyph and shows the tick at the right end. Click the Status chip (Column): Done keeps its colored dot and shows the tick at the right end.
3. Press Escape. Click the Assignee chip: `lioneil` and `Unassigned` each keep their avatar in the left slot. Pick `lioneil`: the menu closes, the chip shows the avatar, and reopening the menu shows the tick at the right end of the `lioneil` row with its avatar still at the left. Pick `Unassigned` again.
4. Press Escape. Click the Parent chip: "Open ABC-0001" comes first with its icon and no tick column, then the ABC-0001 and "No parent" rows with their labels lined up, and the tick at the right end of the ABC-0001 row. Press Escape.
5. Click More actions: Copy link, Copy file path, Archive and Delete permanently keep their icons at the left and show no tick. Press Escape and close the drawer.
6. Click the Sort control (the toolbar button that reads "Manual order"): the rows have no leading slot, and the chosen row shows a tick at the right end. Pick another order and reopen it: the tick moved with the choice. Pick Manual order again.
7. Click the board's Type, Assignee, Priority, Label and Sprint filters in turn: ticking a value adds its tick at the right end of the row and the menu stays open (a filter is a checkbox menu). With this data, Priority offers High, Medium and Low with their icons at the left, Assignee offers Unassigned with its avatar, and Type, Label and Sprint (only "No sprint") have no leading slot. Clear the filters with the toolbar's Clear button.
8. Click New ticket and open its Type, Priority, Lane, Assignee and Sprint menus: the same layout in each. Close the modal with Escape.
9. Open ABC-0002 again. Next to Links, click Add, then the kind button (it reads Blocks) to open the kind menu: no leading slot, the tick at the right end of the chosen kind. Open Settings (the gear at the top right), set Theme to Dark, close Settings with Escape, and with ABC-0002's drawer still open repeat step 1: the tick is the accent color and is readable against the menu panel and the hovered row. Narrow the window to 390 px (DevTools device mode) and repeat step 1: the menu stays inside the window and the page has no sideways scroll. (The New ticket modal's Sprint menu can run a few pixels past the bottom at 390 px; that is a known bug filed separately.)
10. Optional, needs a second device: stop the server with Ctrl+C, run `cd /tmp/menu-tick && /storage/development/lioneil/diskette/diskette serve --host <this machine's LAN address> --port 7711` (without `--allow-writes`), and open the address it prints on the other device. The drawer shows no field menus, and the Sort control and board filters show the new layout.

### Cleanup

1. Press Ctrl+C in the server's terminal.
2. `rm -rf /tmp/menu-tick`.
