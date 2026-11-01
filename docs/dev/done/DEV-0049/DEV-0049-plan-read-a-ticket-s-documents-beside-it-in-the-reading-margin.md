# Read a ticket's documents in a drawer stacked beside it: Implementation Plan

**Code:** DEV-0049 · **Date:** 2026-11-01 · **Ticket:** [DEV-0049-ticket-read-a-ticket-s-documents-beside-it-in-the-reading-margin.md](DEV-0049-ticket-read-a-ticket-s-documents-beside-it-in-the-reading-margin.md) · **Spec:** [DEV-0049-spec-read-a-ticket-s-documents-beside-it-in-the-reading-margin.md](DEV-0049-spec-read-a-ticket-s-documents-beside-it-in-the-reading-margin.md)

**Estimate:** 8 points: 3 phases and 9 tasks. The keys in the ticket drawer, the Read the spec header button and the copy items in the ⋯ menu are DEV-0050, which builds on this plan's code.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** Open a ticket's documents in a document drawer stacked between the ticket drawer and the reading margin, and retire the Documents accordion.

**Design:** Approved by the user on 2026-11-01 against the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0049/progress/mockup/index.html`. Its `document-drawer.js` (layout math, motion) and `styles/document-drawer.css` are the reference for widths, timings, give-way order, classes and colors.

**Architecture:** `useDrawerStack` replaces `useDrawerSize` and `useResizablePanel` with one layout of three widths written as registered custom properties on the ticket drawer. `DrawerPanel.vue` is the dock panel with its resize handles that both drawers render through. `DocumentDrawer.vue` is a child of the ticket drawer's element, positioned to its right, so it is inside the board's modal dialog and focus trap. The address (`?doc=<path>`) is the open-document state, read and written by `useDocumentDrawer`.

**Tech stack:** Vue 3.5 `<script setup>`, vue-router 4, Vitest 5 (node environment, `// @vitest-environment happy-dom` per file where a DOM is needed), ESLint with the repo's local rules, Prettier, Stylelint, cspell, Go for the binary, headless Chrome through `playwright-core` for browser checks.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion or spec reference in code, comments, test names or commit messages.
- Comments in plain words, with no em dash and no en dash. Vue code uses JSDoc 3 tags: `@typedef Props` (and `Emits` where a component emits) plus `/** @type {Props} */` on `defineProps`, `@param`/`@returns` on composable functions, `@type` on refs where the type is not obvious, as in `web/src/components/shells/SprintDetails.vue` and `web/src/components/controls/Button.vue`.
- New CSS classes use whole words (`dk-document-toggle`, `file-name`; never `dk-doc-btn` or `fn`).
- Component scripts are wiring only (`local/no-littering`): imports, macros, composable calls, `computed`/`ref`/`useTemplateRef` declarations and data constants. A function in a component script may only be a one-expression argument passed straight to `computed` or a composable call; an arrow inside an object literal is refused, so pass refs or computeds there. Template event handlers are a method reference, one call or `$emit()`.
- A composable file `useX.js` exports exactly one function, `useX` (`local/composable-shape`). Files under `web/src/` stay in the allowed folders (`local/folder-structure`). A `dk-*` class is written in one component's template only (`local/no-shared-class`) and is not styled in `src/styles/app.css` outside its reduced-motion block (`local/no-global-component-class`). Templates use the controls in `components/controls/` in place of raw `button`, `input`, `select` and `textarea` elements.
- Composables are tested with Vitest in `web/tests/`. Components have no unit tests in this repo; the browser walkthroughs cover them.
- At the end of every task: `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` exits 0. Run `npm run format` first when Prettier reports the edited files.
- Browser checks by an agent use headless Chrome through `playwright-core` installed in `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw` (CommonJS scripts: `const { chromium } = require('playwright-core')`, `chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })`) against `./diskette serve --port <port>` started in the background, its PID written to a file and stopped with `kill` afterwards. The User Testing Guide for the human runs the server in the foreground and stops it with Ctrl+C.

## Code grounding

- Create: `web/src/composables/useDrawerStack.js`: the three widths, their limits, give-way order, handles, glide and style.
- Delete: `web/src/composables/useDrawerSize.js`, `web/src/composables/useResizablePanel.js`, `web/tests/useResizablePanel.test.js`: replaced by the stack and its tests.
- Modify: `web/src/preferences.js:16-19`: add `drawerDocument: 'diskette.drawer.document'`.
- Create: `web/src/components/shells/DrawerPanel.vue`: a dock panel with its left handle and optional margin handle.
- Modify: `web/src/components/ticket/ItemDetail.vue`: root `:66-100` becomes a `DrawerPanel` on the stack; documents `:152-169` become rows; the ticket's content is wrapped for the inert cover; the document drawer joins after the body `:178`; styles `:184-203` (placement), `:276-280` (accordion rule). The header `:102-129` is unchanged.
- Modify: `web/src/styles/app.css:1-25` (registered widths), `:61-85` (reduced motion list).
- Create: `web/src/composables/useDocumentDrawer.js`: the open document from `?doc=`, open, close, toggle, focus return, announcements, removal.
- Create: `web/src/composables/useDocumentLabel.js`: a document's kind title, file name, icon, file address and copy path.
- Modify: `web/src/composables/useDocumentFile.js:1-48`: rewritten to load the drawer's file, reload it live, keep the scroll and focus the heading.
- Modify: `web/src/composables/useOutline.js:19`: label lookup reads `[data-kind]`.
- Modify: `web/src/components/document/DocSection.vue:1-115`: one row with a toggle and a copy button.
- Create: `web/src/components/document/DocumentDrawer.vue`: header, outline, rendered document, motion and cover styles.
- Create: `web/src/components/icons/IconArrowLeft.vue`: Lucide arrow-left for the back button.
- Modify: `web/src/composables/useTicketPanel.js:27,46-51,61`: own the document drawer state, Escape closes the document first, return `documents`.
- Modify: `web/src/composables/useAddDocument.js:42-49`: focus the new row after adding.
- Modify: `web/src/composables/useFocusTrap.js:15`: skip controls inside an inert element.
- Test: `web/tests/useDrawerStack.test.js`, `useDocumentDrawer.test.js`, `useDocumentLabel.test.js`, `useDocumentFile.test.js`, `useOutline.test.js`, `useFocusTrap.test.js` (added case).

## Confidence

- Stack layout: ported from the mockup's `stackLayout` (`progress/mockup/document-drawer.js:28-43`) with the panel API of `useResizablePanel.js:30-106`, so `ResizeHandle` wiring stays as in `ItemDetail.vue:74-99`. Rejected: three `useResizablePanel` instances with reserves, because the shown width (give-way clamp) and the drag limit (room the others leave) are two different clamps that one `max` cannot express. The mockup's 960 px cap on the ticket drawer is left out to keep today's limits.
- Document drawer inside the ticket drawer element: the ticket drawer is the modal dialog (`ItemDetail.vue:66-72`) with `useFocusTrap` (`:62`) and the Escape handler (`useTicketPanel.js:46-51`); a child region needs no second trap and no second Escape path. The margin fill is already drawn outside the element with `::after` at `left: 100%` (`ItemDetail.vue:194-203`), and `.dock-panel` sets no overflow (`imago-components.css:471`), so a child at `left: 100%` shows. Rejected: a sibling drawer in `KanbanBoard.vue:45-52`, which would sit outside `aria-modal` and need its own trap.
- Address as state: `useMarkdown.js:84,123` already writes `?doc=<path>` links, and `useTicketRoute.js:15` keeps only filter keys when opening another ticket, so the close on another ticket comes free. Writes use `router.replace`, as `useFilterUrl.js:24` does.
- Motion: a `Transition` freezes a leaving element's last render, so the `cover` class and `--dk-document-final` width stay on the closing drawer; `:css` false skips all motion. Mirrors `FadeTransition.vue:2` for class names.

Confidence is high on each piece. The one judgement call is the animation timing between a route change and the stack's glide; both read the same `code` and `open` inputs in one watcher each, so neither depends on the other's order. The code in this plan was applied to a scratch copy of `web/` on 2026-11-01: lint, Prettier, Stylelint, cspell, the Vitest suite and the build passed, and a headless run showed the widths, the glide, the cover and the phone sheet as the Manual steps describe.

## Batching

- Tasks 3, 4 and 5 are independent composables and can run in parallel, alongside Phase 1; Tasks 6 and 7 follow, and Phase 2 ships only when both are in.
- Task 8 is independent and can run any time before Task 9.

---

## Phase 1: One stack of widths, and the drawer panel shell

The ticket drawer and the reading margin move onto `useDrawerStack`, and the ticket drawer renders through `DrawerPanel`. No document drawer exists yet, so the board looks and behaves as before. Testable alone: the ticket drawer's and the margin's widths, handles and saved keys are unchanged.

### Task 1: The drawer stack

**Files:**
- Create: `web/src/composables/useDrawerStack.js`
- Modify: `web/src/preferences.js`
- Delete: `web/src/composables/useDrawerSize.js`, `web/src/composables/useResizablePanel.js`, `web/tests/useResizablePanel.test.js`
- Test: `web/tests/useDrawerStack.test.js`

**Interfaces:**
- Consumes: `useMediaQuery(query: string) -> Ref<boolean>`; `PREFERENCES.drawerWidth` (`'diskette.drawer.width'`), `PREFERENCES.drawerMargin` (`'diskette.drawer.margin'`), and the new `PREFERENCES.drawerDocument` (`'diskette.drawer.document'`).
- Produces: `useDrawerStack({ code: MaybeRefOrGetter<string>, open: MaybeRefOrGetter<boolean> }) -> { ticket: StackPanel, document: StackPanel, margin: StackPanel, beside: ComputedRef<boolean>, cover: ComputedRef<boolean>, animate: Ref<boolean>, moving: Ref<{ duration: number, easing: string } | null>, finalWidth: Ref<number>, style: ComputedRef<Record<string, string>> }`, where `StackPanel = { width: ComputedRef<number>, max: ComputedRef<number>, min: number, initial: number, dragging: Ref<boolean>, onDown(e: PointerEvent), onMove(e: PointerEvent), onUp(), onResizeKey(e: KeyboardEvent), setWidth(w: number, save?: boolean) }`.

- [x] **Step 1: Write the failing test** `web/tests/useDrawerStack.test.js`:

```js
// @vitest-environment happy-dom
import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDrawerStack } from '@/composables/useDrawerStack.js';

const KEYS = {
  ticket: 'diskette.drawer.width',
  document: 'diskette.drawer.document',
  margin: 'diskette.drawer.margin',
};

let scopes = [];
let reduce = false;

// Runs the stack inside a scope, as the ticket drawer's setup would. code and open are refs the test changes.
function make({ code = 'DEV-0010', open = false } = {}) {
  const scope = effectScope();
  scopes.push(scope);
  const state = { code: ref(code), open: ref(open) };
  return { state, ...scope.run(() => useDrawerStack(state)) };
}

// The three widths in stack order: ticket, document, margin.
const widths = (s) => [s.ticket.width.value, s.document.width.value, s.margin.width.value];

// Resizes the window as the browser would.
function resize(width) {
  window.innerWidth = width;
  window.dispatchEvent(new Event('resize'));
}

// A pointer event as a handle's listeners receive it.
const pointer = (clientX, button = 0) => ({
  button,
  clientX,
  pointerId: 1,
  preventDefault() {},
  currentTarget: { setPointerCapture() {} },
});

// A key event as a handle's keydown listener receives it.
const key = (name, shiftKey = false) => ({ key: name, shiftKey, preventDefault: vi.fn() });

describe('the drawer stack', () => {
  beforeEach(() => {
    localStorage.clear();
    window.innerWidth = 1440;
    reduce = false;
    window.matchMedia = (query) => ({
      matches: reduce && query.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    });
  });

  afterEach(() => {
    scopes.forEach((scope) => scope.stop());
    scopes = [];
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts at 480, 680 and no margin with nothing stored', () => {
    expect(widths(make({ open: true }))).toEqual([480, 680, 0]);
  });

  it('restores the widths stored under their three keys', () => {
    localStorage.setItem(KEYS.ticket, '500');
    localStorage.setItem(KEYS.document, '600');
    localStorage.setItem(KEYS.margin, '100');
    expect(widths(make({ open: true }))).toEqual([500, 600, 100]);
  });

  it('falls back to the initial widths when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 680, 0]);
    expect(() => s.document.setWidth(500, true)).not.toThrow();
    expect(s.document.width.value).toBe(500);
  });

  it('lays out the ticket drawer and the margin alone while no document is open', () => {
    localStorage.setItem(KEYS.margin, '200');
    const s = make();
    expect(widths(s)).toEqual([480, 0, 200]);
    expect(s.beside.value).toBe(false);
    expect(s.cover.value).toBe(false);
    expect(s.ticket.max.value).toBe(1080);
    expect(s.margin.max.value).toBe(800);
  });

  it('gives way with the margin first, and brings it back when the document closes', () => {
    localStorage.setItem(KEYS.margin, '200');
    const s = make();
    s.state.open.value = true;
    expect(widths(s)).toEqual([480, 680, 120]);
    expect(s.beside.value).toBe(true);
    s.state.open.value = false;
    expect(widths(s)).toEqual([480, 0, 200]);
  });

  it('narrows the document drawer to its minimum next, then the ticket drawer', () => {
    localStorage.setItem(KEYS.margin, '200');
    window.innerWidth = 1100;
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 460, 0]);
    resize(960);
    expect(widths(s)).toEqual([380, 420, 0]);
    expect(s.beside.value).toBe(true);
  });

  it('covers the ticket drawer below 940 px and on a phone', () => {
    window.innerWidth = 939;
    const s = make({ open: true });
    expect(s.cover.value).toBe(true);
    expect(s.beside.value).toBe(false);
    expect(widths(s)).toEqual([480, 0, 0]);
    resize(390);
    expect(s.cover.value).toBe(true);
  });

  it('never lets a drag or a key squeeze the neighboring panel', () => {
    localStorage.setItem(KEYS.margin, '120');
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 680, 120]);
    s.ticket.setWidth(600);
    s.document.setWidth(900);
    s.margin.setWidth(400);
    s.document.onResizeKey(key('ArrowLeft'));
    expect(widths(s)).toEqual([480, 680, 120]);
  });

  it('steps the document drawer with the keys and saves it under its own key', () => {
    const s = make({ open: true });
    s.document.onResizeKey(key('ArrowLeft'));
    expect(s.document.width.value).toBe(704);
    expect(localStorage.getItem(KEYS.document)).toBe('704');
    s.document.onResizeKey(key('ArrowRight', true));
    expect(s.document.width.value).toBe(608);
    s.document.onResizeKey(key('Home'));
    expect(s.document.width.value).toBe(420);
    s.document.onResizeKey(key('End'));
    expect(s.document.width.value).toBe(800);
    expect(localStorage.getItem(KEYS.ticket)).toBeNull();
  });

  it('leaves other keys alone', () => {
    const event = key('a');
    make({ open: true }).document.onResizeKey(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('sets a width from where the drag began and saves it on pointer up', () => {
    const s = make();
    s.ticket.onDown(pointer(1000));
    expect(s.ticket.dragging.value).toBe(true);
    expect(document.body.classList.contains('dk-resizing')).toBe(true);
    s.ticket.onMove(pointer(940));
    expect(s.ticket.width.value).toBe(540);
    expect(localStorage.getItem(KEYS.ticket)).toBeNull();
    s.ticket.onUp();
    expect(s.ticket.dragging.value).toBe(false);
    expect(localStorage.getItem(KEYS.ticket)).toBe('540');
  });

  it('ignores a drag that does not start with the primary button', () => {
    const s = make();
    s.ticket.onDown(pointer(1000, 2));
    expect(s.ticket.dragging.value).toBe(false);
  });

  it('resets a width to its initial value', () => {
    const s = make({ open: true });
    s.document.setWidth(500, true);
    s.document.setWidth(s.document.initial, true);
    expect(s.document.width.value).toBe(680);
    expect(localStorage.getItem(KEYS.document)).toBe('680');
  });

  it('writes the three widths as custom properties', () => {
    localStorage.setItem(KEYS.margin, '200');
    expect(make({ open: true }).style.value).toEqual({
      '--dk-drawer-w': '480px',
      '--dk-document-w': '680px',
      '--dk-drawer-margin': '120px',
    });
  });

  it('glides the widths when a document opens or closes on the ticket on screen', async () => {
    vi.useFakeTimers();
    const s = make();
    s.state.open.value = true;
    await nextTick();
    expect(s.animate.value).toBe(true);
    expect(s.moving.value).toEqual({ duration: 280, easing: 'var(--ease-out)' });
    expect(s.style.value['--dk-stack-duration']).toBe('280ms');
    expect(s.style.value['--dk-stack-easing']).toBe('var(--ease-out)');
    vi.advanceTimersByTime(320);
    expect(s.moving.value).toBeNull();
    s.state.open.value = false;
    await nextTick();
    expect(s.moving.value).toEqual({ duration: 180, easing: 'var(--ease)' });
  });

  it('places a document that arrives with its ticket at once', async () => {
    const s = make({ code: '' });
    s.state.code.value = 'DEV-0010';
    s.state.open.value = true;
    await nextTick();
    expect(s.animate.value).toBe(false);
    expect(s.moving.value).toBeNull();
  });

  it('never animates with reduced motion', async () => {
    reduce = true;
    const s = make();
    s.state.open.value = true;
    await nextTick();
    expect(s.animate.value).toBe(false);
    expect(s.moving.value).toBeNull();
  });

  it('animates a covering document without gliding the widths', async () => {
    window.innerWidth = 900;
    const s = make();
    s.state.open.value = true;
    await nextTick();
    expect(s.animate.value).toBe(true);
    expect(s.moving.value).toBeNull();
  });

  it('keeps the last open document width for the drawer that is closing', async () => {
    const s = make({ open: true });
    expect(s.finalWidth.value).toBe(680);
    s.state.open.value = false;
    await nextTick();
    expect(s.document.width.value).toBe(0);
    expect(s.finalWidth.value).toBe(680);
  });

  it('stops listening to the window and clears the body class when its scope ends', () => {
    const s = make();
    s.ticket.onDown(pointer(1000));
    scopes.forEach((scope) => scope.stop());
    scopes = [];
    expect(document.body.classList.contains('dk-resizing')).toBe(false);
    resize(700);
    expect(s.ticket.width.value).toBe(480);
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useDrawerStack.test.js` → FAIL (`Failed to resolve import "@/composables/useDrawerStack.js"`).
- [x] **Step 3: Add the key.** In `web/src/preferences.js`, after the `drawerMargin` entry, add:

```js
  // the document drawer's width, between the ticket drawer and the reading margin
  drawerDocument: 'diskette.drawer.document',
```

- [x] **Step 4: Create** `web/src/composables/useDrawerStack.js`:

```js
import { computed, onScopeDispose, reactive, ref, toValue, watch } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { PREFERENCES } from '@/preferences.js';

// The room kept free for the board at the window's left, and the widest window that is a phone.
const GAP = 160;
const PHONE = 760;
// Each panel's narrowest width, its width with nothing saved, and the browser storage key it is saved under.
const LIMITS = {
  ticket: { min: 360, initial: 480, key: PREFERENCES.drawerWidth },
  document: { min: 420, initial: 680, key: PREFERENCES.drawerDocument },
  margin: { min: 0, initial: 0, key: PREFERENCES.drawerMargin },
};
// How the widths glide when a document opens or closes beside the ticket.
const OPEN = { duration: 280, easing: 'var(--ease-out)' };
const CLOSE = { duration: 180, easing: 'var(--ease)' };

const clamp = (value, low, high) => Math.round(Math.max(low, Math.min(high, value)));

// The three widths for a window width. When room runs short the margin gives way first, then the document drawer
// narrows to its minimum, then the ticket drawer to its own. Below what both drawers need at their minimums, or on a
// phone, an open document covers the ticket drawer and takes no width of its own. Each panel's maximum is the room
// the other two leave, so a drag never squeezes a neighbor.
function stackLayout(viewport, wanted, documentOpen) {
  const room = viewport - GAP;
  const fitsBoth = viewport > PHONE && room >= LIMITS.ticket.min + LIMITS.document.min;
  const beside = documentOpen && fitsBoth;
  const ticket = clamp(wanted.ticket, LIMITS.ticket.min, room - (beside ? LIMITS.document.min : 0));
  const reading = beside ? clamp(wanted.document, LIMITS.document.min, room - ticket) : 0;
  const margin = clamp(wanted.margin, 0, room - ticket - reading);
  return {
    ticket,
    document: reading,
    margin,
    fitsBoth,
    beside,
    cover: documentOpen && !fitsBoth,
    max: {
      ticket: Math.max(LIMITS.ticket.min, room - reading - margin),
      document: Math.max(LIMITS.document.min, room - ticket - margin),
      margin: Math.max(0, room - ticket - reading),
    },
  };
}

// Reads a saved width, or the initial one when nothing valid is saved or storage is blocked.
function stored({ key, initial }) {
  try {
    return Number(localStorage.getItem(key)) || initial;
  } catch {
    return initial;
  }
}

/**
 * @typedef {object} StackPanel
 * @property {import('vue').ComputedRef<number>} width - The width shown, in pixels.
 * @property {import('vue').ComputedRef<number>} max - The widest a drag or a key can make it: the room the others leave.
 * @property {number} min - The narrowest it can be.
 * @property {number} initial - The width with nothing saved, and the one a double click resets to.
 * @property {import('vue').Ref<boolean>} dragging - Whether a drag is under way.
 * @property {(e: PointerEvent) => void} onDown - Starts a drag from the handle.
 * @property {(e: PointerEvent) => void} onMove - Follows the pointer while dragging.
 * @property {() => void} onUp - Ends the drag and saves the width.
 * @property {(e: KeyboardEvent) => void} onResizeKey - Steps the width with the arrows, Home and End.
 * @property {(w: number, save?: boolean) => void} setWidth - Sets the width, and saves it when asked.
 */

/**
 * The widths of the ticket drawer, the document drawer and the reading margin, which share the window right of the
 * board's gap. Each width is kept in this browser under its own key. The layout follows the window and whether a
 * document is open, and the style writes it as custom properties the drawers read.
 *
 * @param {object} options - What the stack follows.
 * @param {import('vue').MaybeRefOrGetter<string>} options.code - The code of the ticket on screen, or '' while it loads.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.open - Whether a document is open.
 * @returns {{
 *   ticket: StackPanel,
 *   document: StackPanel,
 *   margin: StackPanel,
 *   beside: import('vue').ComputedRef<boolean>,
 *   cover: import('vue').ComputedRef<boolean>,
 *   animate: import('vue').Ref<boolean>,
 *   moving: import('vue').Ref<{ duration: number, easing: string } | null>,
 *   finalWidth: import('vue').Ref<number>,
 *   style: import('vue').ComputedRef<Record<string, string>>,
 * }} The three panels, the mode, the motion and the style that holds the widths.
 */
export function useDrawerStack({ code, open }) {
  const viewport = ref(window.innerWidth);
  const wanted = reactive({
    ticket: stored(LIMITS.ticket),
    document: stored(LIMITS.document),
    margin: stored(LIMITS.margin),
  });
  const layout = computed(() => stackLayout(viewport.value, wanted, toValue(open)));
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');

  // One panel's width, its limits and its handle's listeners. Dragging the handle left widens the panel, and with
  // focus the arrow keys step it by 24 pixels, or 96 with Shift.
  function panel(name) {
    const { min, initial, key } = LIMITS[name];
    const width = computed(() => layout.value[name]);
    const max = computed(() => layout.value.max[name]);
    const dragging = ref(false);
    let startX = 0;
    let startWidth = 0;

    // Sets the width inside the room the other panels leave, and saves the width shown when asked. Blocked storage
    // keeps the width until the page closes.
    function setWidth(w, save = false) {
      wanted[name] = clamp(w, min, max.value);
      if (!save) return;
      wanted[name] = width.value;
      try {
        localStorage.setItem(key, String(width.value));
      } catch {
        // Storage is unavailable, so the width lasts until the page closes.
      }
    }

    // Records where the drag began, so the edge stays under the pointer at the spot where it was grabbed.
    function onDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      startX = e.clientX;
      startWidth = width.value;
      dragging.value = true;
      document.body.classList.add('dk-resizing');
    }

    // Widens the panel by the distance the pointer moved left of where the drag began.
    function onMove(e) {
      if (dragging.value) setWidth(startWidth - (e.clientX - startX));
    }

    // Ends the drag and saves the width it reached.
    function onUp() {
      if (!dragging.value) return;
      dragging.value = false;
      document.body.classList.remove('dk-resizing');
      setWidth(width.value, true);
    }

    // Steps the width by 24 pixels, or 96 with Shift, and jumps to an end with Home or End.
    function onResizeKey(e) {
      const step = e.shiftKey ? 96 : 24;
      if (e.key === 'ArrowLeft') setWidth(width.value + step, true);
      else if (e.key === 'ArrowRight') setWidth(width.value - step, true);
      else if (e.key === 'Home') setWidth(min, true);
      else if (e.key === 'End') setWidth(max.value, true);
      else return;
      e.preventDefault();
    }

    return { width, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth };
  }

  const ticket = panel('ticket');
  const documentPanel = panel('document');
  const margin = panel('margin');
  const beside = computed(() => layout.value.beside);
  const cover = computed(() => layout.value.cover);

  // A document opened or closed on the ticket already on screen animates. One that arrives or leaves with its ticket,
  // on a reload, a shared link or another ticket, takes its place at once, as every change does with reduced motion.
  // Only a window wide enough for both drawers moves the widths; a covering document leaves them alone.
  const animate = ref(false);
  const moving = ref(null);
  let timer = 0;
  watch([() => toValue(code), () => toValue(open)], ([now, isOpen], [was, wasOpen]) => {
    if (isOpen === wasOpen) return;
    animate.value = now !== '' && now === was && !reduced.value;
    clearTimeout(timer);
    moving.value = animate.value && layout.value.fitsBoth ? (isOpen ? OPEN : CLOSE) : null;
    if (!moving.value) return;
    timer = setTimeout(() => {
      moving.value = null;
    }, moving.value.duration + 40);
  });

  // The closing drawer keeps laying out its content at the width it had, while its own width glides to nothing.
  const finalWidth = ref(layout.value.document);
  watch(
    () => layout.value.document,
    (w) => {
      if (w > 0) finalWidth.value = w;
    },
  );

  const style = computed(() => ({
    '--dk-drawer-w': `${layout.value.ticket}px`,
    '--dk-document-w': `${layout.value.document}px`,
    '--dk-drawer-margin': `${layout.value.margin}px`,
    ...(moving.value && {
      '--dk-stack-duration': `${moving.value.duration}ms`,
      '--dk-stack-easing': moving.value.easing,
    }),
  }));

  /** Keeps the layout in step with the window. */
  const onWindowResize = () => {
    viewport.value = window.innerWidth;
  };
  window.addEventListener('resize', onWindowResize);
  onScopeDispose(() => {
    window.removeEventListener('resize', onWindowResize);
    document.body.classList.remove('dk-resizing');
    clearTimeout(timer);
  });

  return { ticket, document: documentPanel, margin, beside, cover, animate, moving, finalWidth, style };
}
```

- [x] **Step 5: Run it, watch it pass:** same command → PASS (19 tests).
- [x] **Step 6: Leave the old composables in place for now.** `ItemDetail.vue` still imports `useDrawerSize`; Task 2 switches it over and deletes both files and their test. Run `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 7: Commit:** `git add -A web && git commit -m "feat(web): lay out the ticket drawer, a document drawer and the margin as one stack"`.

### Task 2: The drawer panel shell, and the ticket drawer on the stack

**Files:**
- Create: `web/src/components/shells/DrawerPanel.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`
- Modify: `web/src/styles/app.css`
- Delete: `web/src/composables/useDrawerSize.js`, `web/src/composables/useResizablePanel.js`, `web/tests/useResizablePanel.test.js`

**Interfaces:**
- Consumes: `useDrawerStack({ code, open }) -> { ticket, document, margin, beside, cover, animate, moving, finalWidth, style }` with `StackPanel = { width, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth }`; `ResizeHandle` with props `label`, `edge` (`left`|`right`), `value`, `min`, `max`, `active`.
- Produces: `<DrawerPanel tag panel label margin handles>` with a default slot; its root is `<component :is="tag" class="dock-panel">`.

- [x] **Step 1: Create** `web/src/components/shells/DrawerPanel.vue`:

```vue
<script setup>
import ResizeHandle from '@/components/controls/ResizeHandle.vue';

/**
 * A drawer: a Gesso dock panel with a resize handle on its left edge for its own width and, when margin is given, one
 * on its right edge for the reading margin beside it. The ticket drawer and the document drawer both render through
 * it; the slot holds the drawer's content.
 *
 * @typedef {Object} Props
 * @property {string} [tag='div'] - The element the panel renders as.
 * @property {import('@/composables/useDrawerStack.js').StackPanel} panel - The width the left handle sets.
 * @property {string} label - The left handle's accessible name.
 * @property {import('@/composables/useDrawerStack.js').StackPanel|null} [margin=null] - The reading margin the right
 *   handle sets; null leaves the right edge without a handle.
 * @property {boolean} [handles=true] - Whether the handles show; false while the panel covers the ticket drawer or is
 *   covered by the document drawer.
 */

/** @type {Props} */
defineProps({
  tag: { type: String, default: 'div' },
  panel: { type: Object, required: true },
  label: { type: String, required: true },
  margin: { type: Object, default: null },
  handles: { type: Boolean, default: true },
});
</script>

<template>
  <component :is="tag" class="dock-panel">
    <template v-if="handles">
      <ResizeHandle
        :label="label"
        :value="panel.width.value"
        :min="panel.min"
        :max="panel.max.value"
        :active="panel.dragging.value"
        @pointerdown="panel.onDown"
        @pointermove="panel.onMove"
        @pointerup="panel.onUp"
        @pointercancel="panel.onUp"
        @dblclick="panel.setWidth(panel.initial, true)"
        @keydown="panel.onResizeKey"
      />
      <ResizeHandle
        v-if="margin"
        edge="right"
        label="Resize the reading margin"
        :value="margin.width.value"
        :min="margin.min"
        :max="margin.max.value"
        :active="margin.dragging.value"
        @pointerdown="margin.onDown"
        @pointermove="margin.onMove"
        @pointerup="margin.onUp"
        @pointercancel="margin.onUp"
        @dblclick="margin.setWidth(margin.initial, true)"
        @keydown="margin.onResizeKey"
      />
    </template>
    <slot />
  </component>
</template>
```

- [x] **Step 2: Register the widths.** In `web/src/styles/app.css`, after the `body.dk-resizing` rule, add:

```css
/* Global: a registered custom property cannot be scoped to a component. The drawer stack's three widths are typed
   lengths, so the ticket drawer can transition them and the document drawer inside it follows frame by frame. */
@property --dk-drawer-w {
  syntax: '<length>';
  inherits: true;
  initial-value: 480px;
}
@property --dk-document-w {
  syntax: '<length>';
  inherits: true;
  initial-value: 0px;
}
@property --dk-drawer-margin {
  syntax: '<length>';
  inherits: true;
  initial-value: 0px;
}
```

- [x] **Step 3: The ticket drawer's script.** In `web/src/components/ticket/ItemDetail.vue`: replace the `ResizeHandle` import with `import DrawerPanel from '@/components/shells/DrawerPanel.vue';`, replace `import { useDrawerSize } from '@/composables/useDrawerSize.js';` with `import { useDrawerStack } from '@/composables/useDrawerStack.js';`, rename `const panel = useTemplateRef('panel');` to `const drawer = useTemplateRef('drawer');`, and replace the last lines of the script:

```js
const { drawer, margin } = useDrawerSize();

useFocusTrap(panel, () => !isAnyOpen.value);
```

with:

```js
const stack = useDrawerStack({ code: '', open: false });

useFocusTrap(
  () => drawer.value?.$el,
  () => !isAnyOpen.value,
);
```

- [x] **Step 4: The ticket drawer's root.** Replace the opening `<aside ...>` through the second `<ResizeHandle ... />` (template lines 66 to 100) with:

```html
  <DrawerPanel
    ref="drawer"
    tag="aside"
    class="dk-drawer"
    :class="{ 'dk-stack-moving': stack.moving.value }"
    role="dialog"
    aria-modal="true"
    :aria-label="`Ticket ${code}`"
    :style="stack.style.value"
    :panel="stack.ticket"
    label="Resize the ticket panel"
    :margin="stack.margin"
  >
```

and the closing `</aside>` with `</DrawerPanel>`.

- [x] **Step 5: The ticket drawer's place in the stack.** In the `<style scoped>` block, replace the `.dk-drawer.dock-panel` and `.dk-drawer.dock-panel::after` rules with:

```css
/* The ticket drawer is placed in from the window's right edge by the reading margin and, while one is open beside it, the
   document drawer. Its margin fill is drawn right of both. */
.dk-drawer.dock-panel {
  position: absolute;
  top: 0;
  right: calc(var(--dk-drawer-margin) + var(--dk-document-w));
  bottom: 0;
  width: min(var(--dk-drawer-w), calc(100% - var(--dk-drawer-margin) - var(--dk-document-w)));
  z-index: 3;
  box-shadow: var(--shadow-panel);
}
/* The reading margin is part of the drawer, so a click on it does nothing. At zero width nothing is drawn. */
.dk-drawer.dock-panel::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(100% + var(--dk-document-w));
  width: var(--dk-drawer-margin);
  background: var(--surface);
  box-shadow: inset 1px 0 var(--border);
}
/* While a document opens or closes beside the ticket, the three widths glide together, and the document drawer
   inside this one follows them. */
.dk-drawer.dk-stack-moving {
  transition:
    --dk-drawer-w var(--dk-stack-duration) var(--dk-stack-easing),
    --dk-document-w var(--dk-stack-duration) var(--dk-stack-easing),
    --dk-drawer-margin var(--dk-stack-duration) var(--dk-stack-easing);
}
```

- [x] **Step 6: Delete the replaced composables:** `git rm web/src/composables/useDrawerSize.js web/src/composables/useResizablePanel.js web/tests/useResizablePanel.test.js`, then `grep -rn "useDrawerSize\|useResizablePanel" /storage/development/lioneil/diskette/web/src /storage/development/lioneil/diskette/web/tests` prints nothing. The comment in `app.css` over `body.dk-resizing` names "the resize composable", which is still true of `useDrawerStack`.
- [x] **Step 7: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 8: Commit:** `git add -A web && git commit -m "refactor(web): render the ticket drawer through a shared drawer panel on the stack"`.

### Testing

- [x] **Unit** · `web/tests/useDrawerStack.test.js`: defaults and stored widths, blocked storage, closed layout, give-way order at 1440, 1100 and 960 px, cover below 940 px and at 390 px, no squeeze, key steps and saving, drag and save, reset, custom properties, glide on open and close, no glide on arrival, with reduced motion or in cover, the final width, cleanup.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0; `grep -rn "useDrawerSize\|useResizablePanel" web/src web/tests` finds nothing.
- [x] **Verification** · Spec VP-1 (the closed-document part): tick only after its Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, with no document open)*

1. Build: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Start the server: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7749 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
3. In a playwright script under `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` (Chrome at `/usr/bin/google-chrome`, headless), add the init script `localStorage.setItem('diskette.drawer.margin', '200')` and open http://localhost:7749/board/DEV-0033 at 1440 × 900.
4. Expect `aside.dk-drawer` at left 760, width 480 (its right edge at 1240), and computed `--dk-drawer-margin` of `200px`.
5. Focus `[aria-label="Resize the ticket panel"]` and press ArrowLeft: width 504 and `localStorage['diskette.drawer.width']` is `'504'`. Press Home: 360. Double click it: 480.
6. Focus `[aria-label="Resize the reading margin"]` and press ArrowLeft: the drawer's right edge moves to 1216. Press End: the drawer's left edge is at 160. Press Home: right edge at 1440. Set `localStorage['diskette.drawer.margin']` to `'200'` and reload: right edge at 1240 again.
7. Drag the ticket handle 60 px left with `page.mouse`: width 540, saved as `'540'` on release. Double click to reset to 480.
8. Set the viewport to 800 × 900: the drawer is 480 wide and the margin 160. Back to 1440: the margin is 200 again.
9. Set the viewport to 390 × 844: the drawer is a bottom sheet with no handles shown, and `document.documentElement.scrollWidth` is at most 390.
10. Expect no page errors and no console errors.
11. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid)`.

---

## Phase 2: The document drawer beside the ticket

Rows replace the accordion, a click opens the document drawer beside the ticket with the widths gliding, the address names the open document, the drawer reloads live and has its own outline. Testable alone at 1440 px; a narrow window gets a plain covering drawer until Phase 3 refines it.

### Task 3: The open document in the address

**Files:**
- Create: `web/src/composables/useDocumentDrawer.js`
- Test: `web/tests/useDocumentDrawer.test.js`

**Interfaces:**
- Consumes: `useRoute()`, `useRouter().replace(location)`; `useAnnounce() -> { announce(text) }`.
- Produces: `useDocumentDrawer({ ticket?: MaybeRefOrGetter<{code}|null>, docs?: MaybeRefOrGetter<Doc[]> }) -> { path: ComputedRef<string>, doc: ComputedRef<Doc|null>, byReader: Ref<boolean>, isOpen(path): boolean, open(path): Promise<void>, close({ returnFocus?: boolean }?): Promise<void>, toggle(path, { returnFocus?: boolean }?): Promise<void>, focusRow(path): void }`, with `Doc = { kind: string, path: string }`. Rows are found by `[data-doc-path]`.

- [x] **Step 1: Write the failing test** `web/tests/useDocumentDrawer.test.js`:

```js
// @vitest-environment happy-dom
import { effectScope, nextTick, reactive, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({ route: null, router: null }));
const said = vi.hoisted(() => []);
vi.mock('vue-router', () => ({ useRoute: () => nav.route, useRouter: () => nav.router }));
vi.mock('@/composables/useAnnounce.js', () => ({ useAnnounce: () => ({ announce: (text) => said.push(text) }) }));

import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md' };
const PLAN = { kind: 'plan', path: 'docs/dev/done/DEV-0010/DEV-0010-plan-sprints.md' };

let scope;

// The ticket drawer's use of the composable: DEV-0010 on screen with its spec and plan, unless the test says otherwise.
function drawer({ ticket = ref({ code: 'DEV-0010' }), docs = ref([SPEC, PLAN]) } = {}) {
  return { ticket, docs, ...scope.run(() => useDocumentDrawer({ ticket, docs })) };
}

describe('the open document', () => {
  beforeEach(() => {
    nav.route = reactive({ path: '/board/DEV-0010', query: { sprint: 'SPRINT-0001' } });
    nav.router = {
      replace: vi.fn(async (to) => {
        nav.route.path = to.path;
        nav.route.query = to.query;
      }),
    };
    said.length = 0;
    document.body.innerHTML = '';
    scope = effectScope();
  });

  afterEach(() => scope.stop());

  it('opens a document by naming it in the address, keeping the board filters', async () => {
    const d = drawer();
    await d.open(SPEC.path);
    expect(nav.router.replace).toHaveBeenCalledWith({
      path: '/board/DEV-0010',
      query: { sprint: 'SPRINT-0001', doc: SPEC.path },
    });
    expect(d.doc.value).toEqual(SPEC);
    expect(d.isOpen(SPEC.path)).toBe(true);
  });

  it('closes it by taking doc out of the address', async () => {
    nav.route.query = { sprint: 'SPRINT-0001', doc: SPEC.path };
    const d = drawer();
    await d.close();
    expect(nav.route.query).toEqual({ sprint: 'SPRINT-0001' });
    expect(d.doc.value).toBeNull();
  });

  it('toggles the open document closed and another one open', async () => {
    const d = drawer();
    await d.toggle(SPEC.path);
    expect(d.isOpen(SPEC.path)).toBe(true);
    await d.toggle(PLAN.path);
    expect(d.isOpen(PLAN.path)).toBe(true);
    await d.toggle(PLAN.path);
    expect(d.path.value).toBe('');
  });

  it('shows nothing for an address that names no document of the ticket', () => {
    nav.route.query = { doc: 'docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md' };
    expect(drawer().doc.value).toBeNull();
  });

  it('puts focus back on the document row when asked', async () => {
    document.body.innerHTML = `<button data-doc-path="${PLAN.path}">Plan</button><button data-doc-path="${SPEC.path}">Spec</button>`;
    nav.route.query = { doc: SPEC.path };
    await drawer().close({ returnFocus: true });
    expect(document.activeElement.dataset.docPath).toBe(SPEC.path);
  });

  it('announces an open, a swap and a close made on the ticket on screen', async () => {
    const d = drawer();
    await d.open(SPEC.path);
    await nextTick();
    expect(d.byReader.value).toBe(true);
    await d.open(PLAN.path);
    await nextTick();
    await d.close();
    await nextTick();
    expect(said).toEqual(['Reading the spec', 'Reading the plan', 'Closed the plan']);
  });

  it('opens quietly when the document arrives with its ticket', async () => {
    nav.route.query = { doc: SPEC.path };
    const ticket = ref(null);
    const docs = ref([]);
    const d = drawer({ ticket, docs });
    ticket.value = { code: 'DEV-0010' };
    docs.value = [SPEC, PLAN];
    await nextTick();
    expect(d.doc.value).toEqual(SPEC);
    expect(d.byReader.value).toBe(false);
    expect(said).toEqual([]);
  });

  it('closes and says so when the open document is removed', async () => {
    nav.route.query = { doc: PLAN.path };
    const docs = ref([SPEC, PLAN]);
    drawer({ docs });
    docs.value = [SPEC];
    await nextTick();
    expect(said).toEqual(['Closed the plan: its file was removed']);
    expect(nav.route.query.doc).toBeUndefined();
  });

  it('offers open, close and toggle to a caller without the ticket', async () => {
    const d = scope.run(() => useDocumentDrawer());
    await d.open(SPEC.path);
    expect(d.isOpen(SPEC.path)).toBe(true);
    expect(d.doc.value).toBeNull();
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useDocumentDrawer.test.js` → FAIL (`Failed to resolve import "@/composables/useDocumentDrawer.js"`).
- [x] **Step 3: Create** `web/src/composables/useDocumentDrawer.js`:

```js
import { computed, nextTick, ref, toValue, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAnnounce } from '@/composables/useAnnounce.js';

/**
 * Which of the open ticket's documents the document drawer shows. The address names it (?doc=<path>), so a reload or
 * a shared link opens it again, and opening another ticket, whose address has no doc, closes it. Any component can
 * open, close or toggle it. The ticket drawer also passes its ticket and documents, and gets back the document shown
 * and whether the last change came from the reader on the ticket already on screen; it then announces each change,
 * and closes the drawer when a live update removes the file.
 *
 * @param {object} [drawer] - Given by the ticket drawer only.
 * @param {import('vue').MaybeRefOrGetter<{ code: string } | null>} [drawer.ticket] - The ticket on screen, or null while
 *   it loads.
 * @param {import('vue').MaybeRefOrGetter<Array<{ kind: string, path: string }>>} [drawer.docs] - Its documents.
 * @returns {{
 *   path: import('vue').ComputedRef<string>,
 *   doc: import('vue').ComputedRef<{ kind: string, path: string } | null>,
 *   byReader: import('vue').Ref<boolean>,
 *   isOpen: (path: string) => boolean,
 *   open: (path: string) => Promise<void>,
 *   close: (options?: { returnFocus?: boolean }) => Promise<void>,
 *   toggle: (path: string, options?: { returnFocus?: boolean }) => Promise<void>,
 *   focusRow: (path: string) => void,
 * }} The open document and what changes it.
 */
export function useDocumentDrawer({ ticket = null, docs = [] } = {}) {
  const route = useRoute();
  const router = useRouter();
  const { announce } = useAnnounce();

  const path = computed(() => (typeof route.query.doc === 'string' ? route.query.doc : ''));
  const doc = computed(() => toValue(docs).find((d) => d.path === path.value) ?? null);
  const byReader = ref(false);

  const isOpen = (p) => path.value === p;

  // Names p as the address's doc, or removes doc when p is empty, keeping the rest of the query.
  function go(p) {
    const rest = Object.fromEntries(Object.entries(route.query).filter(([k]) => k !== 'doc'));
    return router.replace({ path: route.path, query: p ? { ...rest, doc: p } : rest });
  }

  /** Focuses a document's row in the Documents section, when it is on the page. */
  function focusRow(p) {
    [...document.querySelectorAll('[data-doc-path]')].find((el) => el.dataset.docPath === p)?.focus();
  }

  /** Opens the document at p, unless it is the one open. */
  async function open(p) {
    if (!isOpen(p)) await go(p);
  }

  /** Closes the document drawer, and with returnFocus puts the focus on the row of the document it showed. */
  async function close({ returnFocus = false } = {}) {
    const was = path.value;
    if (!was) return;
    await go('');
    if (!returnFocus) return;
    await nextTick();
    focusRow(was);
  }

  /** Closes the document at p when it is open, else opens it. */
  const toggle = (p, options) => (isOpen(p) ? close(options) : open(p));

  if (ticket) {
    watch(
      [() => toValue(ticket)?.code ?? '', () => doc.value?.path ?? '', () => doc.value?.kind ?? ''],
      ([code, now, kind], [was, , wasKind]) => {
        byReader.value = code !== '' && code === was;
        if (!byReader.value) return;
        if (now) announce(`Reading the ${kind}`);
        else if (path.value) {
          announce(`Closed the ${wasKind}: its file was removed`);
          close();
        } else announce(`Closed the ${wasKind}`);
      },
    );
  }

  return { path, doc, byReader, isOpen, open, close, toggle, focusRow };
}
```

- [x] **Step 4: Run it, watch it pass:** same command → PASS (9 tests).
- [x] **Step 5: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 6: Commit:** `git add -A web && git commit -m "feat(web): keep the open document in the address"`.

### Task 4: A document's label, and its file for the drawer

**Files:**
- Create: `web/src/composables/useDocumentLabel.js`
- Modify: `web/src/composables/useDocumentFile.js` (rewritten)
- Test: `web/tests/useDocumentLabel.test.js`, `web/tests/useDocumentFile.test.js`

**Interfaces:**
- Consumes: `useCopy() -> { copyPath(path): Promise<boolean> }`; `getFile(path): Promise<string>` from `@/api/files.js`; `useLiveUpdates() -> { refreshed: Ref<number> }`.
- Produces: `useDocumentLabel(doc: MaybeRefOrGetter<Doc>) -> { kind: ComputedRef<string>, fileName: ComputedRef<string>, icon: ComputedRef<Component>, fileUrl: ComputedRef<string>, copyPath(): Promise<boolean> }`.
- Produces: `useDocumentFile(doc: MaybeRefOrGetter<Doc>, { body: Ref<HTMLElement|null>, title: Ref<HTMLElement|null>, focus: MaybeRefOrGetter<boolean> }) -> { text: Ref<string|null>, failure: Ref<object|null>, loading: Ref<boolean> }`.

- [x] **Step 1: Write the failing tests.** `web/tests/useDocumentLabel.test.js`:

```js
import { describe, expect, it, vi } from 'vitest';

const copied = vi.hoisted(() => []);
vi.mock('@/composables/useCopy.js', () => ({ useCopy: () => ({ copyPath: (path) => copied.push(path) }) }));

import IconFileText from '@/components/icons/IconFileText.vue';
import IconListOrdered from '@/components/icons/IconListOrdered.vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md' };

describe('a document label', () => {
  it('names a spec by its kind and file name, with its icon and address', () => {
    const label = useDocumentLabel(SPEC);
    expect(label.kind.value).toBe('Spec');
    expect(label.fileName.value).toBe('DEV-0010-spec-sprints.md');
    expect(label.icon.value).toBe(IconNotebookPen);
    expect(label.fileUrl.value).toBe('/files/docs/dev/done/DEV-0010/DEV-0010-spec-sprints.md');
  });

  it('gives a plan its list icon and any other kind the file icon', () => {
    expect(useDocumentLabel({ kind: 'plan', path: 'a/b.md' }).icon.value).toBe(IconListOrdered);
    expect(useDocumentLabel({ kind: 'design', path: 'a/b.md' }).icon.value).toBe(IconFileText);
  });

  it('encodes each part of the address', () => {
    const label = useDocumentLabel({ kind: 'notes', path: 'docs/dev/todo/ABC-0001/a b#1.md' });
    expect(label.fileUrl.value).toBe('/files/docs/dev/todo/ABC-0001/a%20b%231.md');
  });

  it('copies the path', () => {
    useDocumentLabel(SPEC).copyPath();
    expect(copied).toEqual([SPEC.path]);
  });
});
```

`web/tests/useDocumentFile.test.js`:

```js
import { nextTick, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ refreshed: null, getFile: null }));
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => ({ refreshed: fake.refreshed }) }));
vi.mock('@/api/files.js', () => ({ getFile: (path) => fake.getFile(path) }));

import { useDocumentFile } from '@/composables/useDocumentFile.js';

const SPEC = { kind: 'spec', path: 'docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md' };
const PLAN = { kind: 'plan', path: 'docs/dev/done/DEV-0033/DEV-0033-plan-show-the-active-sprint-on-the-web-board.md' };
const textOf = (doc) => `# ${doc.path.split('/').pop()}`;

// Lets pending promises and watchers run.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// A promise the test settles by hand.
function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let doc;
let els;

describe('the document file', () => {
  beforeEach(() => {
    fake.refreshed = ref(0);
    fake.getFile = vi.fn(async (path) => `# ${path.split('/').pop()}`);
    doc = ref(SPEC);
    els = { body: ref({ scrollTop: 0 }), title: ref({ focus: vi.fn() }), focus: false };
  });

  it('shows the skeleton until the file arrives', async () => {
    const wait = deferred();
    fake.getFile = vi.fn(() => wait.promise);
    const file = useDocumentFile(doc, els);
    expect(file.loading.value).toBe(true);
    expect(fake.getFile).toHaveBeenCalledWith(SPEC.path);
    wait.resolve('# Spec');
    await settle();
    expect(file.loading.value).toBe(false);
    expect(file.text.value).toBe('# Spec');
  });

  it('shows why a first load failed', async () => {
    fake.getFile = vi.fn(async () => {
      throw { message: 'Not found', hint: 'The file may have moved.' };
    });
    const file = useDocumentFile(doc, els);
    await settle();
    expect(file.text.value).toBeNull();
    expect(file.failure.value).toEqual({ message: 'Not found', hint: 'The file may have moved.' });
  });

  it('loads another document from the top', async () => {
    const file = useDocumentFile(doc, els);
    await settle();
    els.body.value.scrollTop = 300;
    doc.value = PLAN;
    await nextTick();
    expect(els.body.value.scrollTop).toBe(0);
    await settle();
    expect(file.text.value).toBe(textOf(PLAN));
  });

  it('reloads in place on a live update and keeps the scroll position', async () => {
    const file = useDocumentFile(doc, els);
    await settle();
    els.body.value.scrollTop = 250;
    const wait = deferred();
    fake.getFile = vi.fn(() => wait.promise);
    fake.refreshed.value++;
    await nextTick();
    expect(fake.getFile).toHaveBeenCalledWith(SPEC.path);
    expect(file.loading.value).toBe(false);
    expect(file.text.value).toBe(textOf(SPEC));
    wait.resolve('# Spec, edited');
    await settle();
    expect(file.text.value).toBe('# Spec, edited');
    expect(els.body.value.scrollTop).toBe(250);
  });

  it('keeps the text on screen when a reload fails', async () => {
    const file = useDocumentFile(doc, els);
    await settle();
    fake.getFile = vi.fn(async () => {
      throw { message: 'Not found' };
    });
    fake.refreshed.value++;
    await settle();
    expect(file.text.value).toBe(textOf(SPEC));
    expect(file.failure.value).toBeNull();
  });

  it('drops an answer that a newer load overtook', async () => {
    const first = deferred();
    fake.getFile = vi.fn(() => first.promise);
    const file = useDocumentFile(doc, els);
    fake.getFile = vi.fn(async () => '# Plan');
    doc.value = PLAN;
    await settle();
    first.resolve('# Spec');
    await settle();
    expect(file.text.value).toBe('# Plan');
  });

  it('focuses its heading when the reader opened it', async () => {
    useDocumentFile(doc, { ...els, focus: true });
    await nextTick();
    expect(els.title.value.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('leaves the focus alone when it opened with its ticket', async () => {
    useDocumentFile(doc, els);
    await nextTick();
    expect(els.title.value.focus).not.toHaveBeenCalled();
  });
});
```

- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useDocumentLabel.test.js tests/useDocumentFile.test.js` → FAIL (`useDocumentLabel.js` does not resolve; `useDocumentFile` is called with the old `(doc, el, target)` signature and has no `loading` on first call).
- [x] **Step 3: Create** `web/src/composables/useDocumentLabel.js`:

```js
import { computed, toValue } from 'vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconListOrdered from '@/components/icons/IconListOrdered.vue';
import IconNotebookPen from '@/components/icons/IconNotebookPen.vue';
import { useCopy } from '@/composables/useCopy.js';

// Each kind's icon; any other kind reads as a plain file.
const ICONS = { spec: IconNotebookPen, plan: IconListOrdered };

/**
 * How a ticket's document is named and reached: its kind as a title, its file name, its icon, the address the board
 * serves the file at, and a copy of its path. The document row and the document drawer's header share it.
 *
 * @param {import('vue').MaybeRefOrGetter<{ kind: string, path: string }>} doc - The document.
 * @returns {{
 *   kind: import('vue').ComputedRef<string>,
 *   fileName: import('vue').ComputedRef<string>,
 *   icon: import('vue').ComputedRef<object>,
 *   fileUrl: import('vue').ComputedRef<string>,
 *   copyPath: () => Promise<boolean>,
 * }} The document's names, icon, address and copy.
 */
export function useDocumentLabel(doc) {
  const { copyPath: copyFilePath } = useCopy();
  const kind = computed(() => {
    const k = toValue(doc).kind;
    return k.charAt(0).toUpperCase() + k.slice(1);
  });
  const fileName = computed(() => toValue(doc).path.split('/').pop());
  const icon = computed(() => ICONS[toValue(doc).kind] || IconFileText);
  const fileUrl = computed(() => '/files/' + toValue(doc).path.split('/').map(encodeURIComponent).join('/'));
  const copyPath = () => copyFilePath(toValue(doc).path);
  return { kind, fileName, icon, fileUrl, copyPath };
}
```

- [x] **Step 4: Replace** `web/src/composables/useDocumentFile.js` with:

```js
import { nextTick, ref, toValue, watch } from 'vue';
import { getFile } from '@/api/files.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/**
 * The text of the document the document drawer shows. It loads when the document changes, from the top, and again in
 * place when a live update says the ticket changed on disk, keeping the scroll position, and keeping the text on
 * screen when that reload fails. A drawer the reader opened puts the focus on its heading once it is on the page.
 *
 * @param {import('vue').MaybeRefOrGetter<{ kind: string, path: string }>} doc - The document.
 * @param {object} els - The drawer's parts.
 * @param {import('vue').Ref<HTMLElement | null>} els.body - The element that scrolls the document.
 * @param {import('vue').Ref<HTMLElement | null>} els.title - The heading that names it.
 * @param {import('vue').MaybeRefOrGetter<boolean>} els.focus - Whether to focus the heading when the drawer mounts.
 * @returns {{
 *   text: import('vue').Ref<string | null>,
 *   failure: import('vue').Ref<object | null>,
 *   loading: import('vue').Ref<boolean>,
 * }} The text once loaded, why the first load failed, and whether it is loading.
 */
export function useDocumentFile(doc, { body, title, focus }) {
  const text = ref(null);
  const failure = ref(null);
  const loading = ref(false);
  let turn = 0;

  // A first load shows the skeleton and any failure; a reload keeps what is shown until the new text arrives. An
  // answer that a newer load overtook is dropped.
  async function load(again) {
    const mine = ++turn;
    const top = body.value?.scrollTop ?? 0;
    if (!again) {
      text.value = null;
      failure.value = null;
      loading.value = true;
    }
    try {
      const got = await getFile(toValue(doc).path);
      if (mine !== turn) return;
      text.value = got;
      failure.value = null;
      if (!again) return;
      await nextTick();
      if (body.value) body.value.scrollTop = top;
    } catch (e) {
      if (mine === turn && !again) failure.value = e;
    } finally {
      if (mine === turn) loading.value = false;
    }
  }

  watch(
    () => toValue(doc).path,
    () => {
      if (body.value) body.value.scrollTop = 0;
      load(false);
    },
    { immediate: true },
  );

  const { refreshed } = useLiveUpdates();
  watch(refreshed, () => load(true));

  if (toValue(focus)) nextTick(() => title.value?.focus({ preventScroll: true }));

  return { text, failure, loading };
}
```

`DocSection.vue` still calls `useDocumentFile` with the old arguments until Task 6 rewrites it. Lint, the tests and the build stay green (nothing checks the call's shape), but the accordion stops loading its text in the browser, so Phase 2 ships only once Tasks 6 and 7 are in.

- [x] **Step 5: Run them, watch them pass:** same command → PASS (12 tests).
- [x] **Step 6: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 7: Commit:** `git add -A web && git commit -m "feat(web): load a document for the document drawer and reload it live"`.

### Task 5: Outline groups read any element that names a kind

**Files:**
- Modify: `web/src/composables/useOutline.js:19`
- Test: `web/tests/useOutline.test.js`

**Interfaces:**
- Consumes: `useOutline(scroller: () => HTMLElement|null) -> { headings, groups, active, LEAST, go }`.
- Produces: no new exports; a heading inside any `[data-kind]` element groups under that kind and its Markdown file name.

- [x] **Step 1: Write the failing test** `web/tests/useOutline.test.js`:

```js
// @vitest-environment happy-dom
import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOutline } from '@/composables/useOutline.js';

describe('the outline', () => {
  afterEach(() => vi.restoreAllMocks());

  it('groups the headings of a document under its kind and file name', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.innerHTML = `
      <div id="body"><article data-kind="spec">
        <div class="dk-md" data-path="docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md">
          <h1>Show the active sprint on the web board</h1><h2>Summary</h2><h2>Decisions</h2>
        </div>
      </article></div>`;
    const scope = effectScope();
    const outline = scope.run(() => useOutline(() => document.getElementById('body')));
    expect(outline.headings.value.map((h) => h.text)).toEqual([
      'Show the active sprint on the web board',
      'Summary',
      'Decisions',
    ]);
    expect(outline.groups.value).toEqual([
      { label: 'Spec', file: 'DEV-0033-spec-show-the-active-sprint-on-the-web-board.md', items: [0, 1, 2] },
    ]);
    scope.stop();
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useOutline.test.js` → FAIL (the group's label is `'Ticket'`).
- [x] **Step 3: Change the lookup.** In `web/src/composables/useOutline.js`, replace `const doc = h.closest('.accordion[data-kind]');` with `const doc = h.closest('[data-kind]');`.
- [x] **Step 4: Run it, watch it pass:** same command → PASS.
- [x] **Step 5: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 6: Commit:** `git add -A web && git commit -m "refactor(web): read an outline group's kind from any element that names one"`.

### Task 6: Each document as one row

**Files:**
- Modify: `web/src/components/document/DocSection.vue` (rewritten)
- Modify: `web/src/components/ticket/ItemDetail.vue` (Documents section)
- Modify: `web/src/composables/useAddDocument.js`

**Interfaces:**
- Consumes: `useDocumentLabel(doc) -> { kind, fileName, icon, copyPath }`; `useDocumentDrawer() -> { isOpen(path), toggle(path), focusRow(path) }`; `writes.addDoc(code, kind): Promise<{ kind, path } | null>` (resolves after the ticket has reloaded).
- Produces: `<DocSection :doc>`; the row's toggle has `data-doc-path`.

- [x] **Step 1: Replace** `web/src/components/document/DocSection.vue` with:

```vue
<script setup>
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';

/**
 * One document of a ticket, as a row: a toggle that reads it in the document drawer, pressed while it is the one
 * open, and a button that copies its path.
 *
 * @typedef {Object} Props
 * @property {{ kind: string, path: string }} doc - The document.
 */

/** @type {Props} */
const props = defineProps({
  doc: { type: Object, required: true },
});

const { kind, fileName, icon, copyPath } = useDocumentLabel(() => props.doc);
const { isOpen, toggle } = useDocumentDrawer();
</script>

<template>
  <div class="dk-document-row" :class="{ selected: isOpen(doc.path) }">
    <Button
      variant="bare"
      class="dk-document-toggle"
      :data-doc-path="doc.path"
      :aria-pressed="isOpen(doc.path)"
      :aria-label="`Read the ${doc.kind}, ${fileName}`"
      @click="toggle(doc.path)"
    >
      <component :is="icon" /><span class="kind">{{ kind }}</span
      ><span class="file-name">{{ fileName }}</span>
    </Button>
    <CopyButton
      class="xs dk-document-copy"
      :aria-label="`Copy the path of ${fileName}`"
      title="Copy path"
      :copy="copyPath"
    />
  </div>
</template>

<style scoped>
/* A row reads as the file rows the accordion had: the kind icon, the kind, the file name, then the copy button. The
   open document's row is selected: accent-soft, with its icon and kind in the accent. */
.dk-document-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 -10px;
  padding-right: 8px;
  border-radius: var(--radius-sm);
  transition: background var(--dur-instant) var(--ease);
}
.dk-document-row:hover {
  background: var(--hover);
}
.dk-document-row.selected {
  background: var(--accent-soft);
}
.dk-document-toggle {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}
.dk-document-toggle > :deep(.i) {
  flex-shrink: 0;
  color: var(--text-dim);
}
.dk-document-toggle .kind {
  flex-shrink: 0;
}
.dk-document-toggle .file-name {
  flex: 1;
  min-width: 0;
  font-weight: 400;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-document-toggle[aria-pressed='true'],
.dk-document-toggle[aria-pressed='true'] > :deep(.i) {
  color: var(--accent);
}
.dk-document-toggle:focus-visible,
.dk-document-copy:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: calc(var(--focus-width) * -1);
}
.dk-document-copy {
  flex-shrink: 0;
  color: var(--text-dim);
}
.dk-document-copy.done {
  color: var(--success);
}
</style>
```

- [x] **Step 2: The Documents section.** In `web/src/components/ticket/ItemDetail.vue`, replace:

```html
          <div v-if="docs.length" class="dk-docs">
            <DocSection v-for="d in docs" :key="d.path" :doc="d" :root="root" :target="route.query.doc === d.path" />
          </div>
          <SectionEmpty v-else>No documents yet.</SectionEmpty>
```

with:

```html
          <div v-if="docs.length" class="dk-docs">
            <DocSection v-for="d in docs" :key="d.path" :doc="d" />
          </div>
          <SectionEmpty v-else>No spec yet.</SectionEmpty>
```

Remove `import { useRoute } from 'vue-router';` and `const route = useRoute();`, which nothing else reads. In the styles, change the rule that removes dividers to `.dk-drawer .kd-sec { border: 0; }` (drop `.dk-drawer :deep(.accordion)`) and its comment to "The drawer reads as one document: its sections have no dividing lines.", and add:

```css
/* The document rows, two pixels apart */
.dk-docs {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
```

- [x] **Step 3: Focus the new row after adding.** In `web/src/composables/useAddDocument.js`, change the import to `import { computed, nextTick, ref, watch } from 'vue';`, add `import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';`, add `const { focusRow } = useDocumentDrawer();` under `const { meta } = useMeta();`, and replace `add`:

```js
  // The new document's row takes the focus, so it can be read or copied from there; the document does not open.
  async function add(kind) {
    const doc = await writes.addDoc(code.value, kind);
    if (!doc) return;
    if (meta.value && !(meta.value.doc_kinds ?? []).includes(kind)) {
      meta.value = { ...meta.value, doc_kinds: [...(meta.value.doc_kinds ?? []), kind] };
    }
    overlay.close({ restore: false });
    await nextTick();
    focusRow(doc.path);
  }
```

- [x] **Step 4: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0. Until Task 7 lands, a row toggles `?doc=` without a drawer to show it; the phase ships with Task 7.
- [x] **Step 5: Commit:** `git add -A web && git commit -m "feat(web): show each document as a row that toggles it"`.

### Task 7: The document drawer

**Files:**
- Create: `web/src/components/document/DocumentDrawer.vue`
- Modify: `web/src/composables/useTicketPanel.js`
- Modify: `web/src/components/ticket/ItemDetail.vue`
- Modify: `web/src/styles/app.css` (reduced motion list)

**Interfaces:**
- Consumes: `useDocumentLabel(doc) -> { kind, fileName, icon, fileUrl, copyPath }`; `useDocumentFile(doc, { body, title, focus }) -> { text, failure, loading }`; `useDocumentDrawer({ ticket, docs }) -> { doc, byReader, close, ... }`; `useDrawerStack({ code, open }) -> { document, margin, beside, cover, animate, moving, finalWidth, style }`; `DrawerPanel` props `tag`, `panel`, `label`, `margin`, `handles`; `Markdown` props `source`, `path`, `root`; `OutlineRail` prop `scroller`; `SkeletonLines` prop `title`; `MarkdownWindow`; `CopyButton` prop `copy`.
- Produces: `<DocumentDrawer :doc :root :panel :margin :cover :final-width :focus-on-open>`; `useTicketPanel(...)` also returns `documents`.

- [x] **Step 1: Escape and the open document in the ticket panel.** In `web/src/composables/useTicketPanel.js`, add `import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';`, add after the `docs` computed:

```js
  // The document read beside the ticket, named in the address.
  const documents = useDocumentDrawer({ ticket: shown, docs });
```

replace `onEscape` with:

```js
  // Escape closes the open document first, with the focus back on its row, then the ticket.
  function onEscape(e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    if (documents.doc.value) documents.close({ returnFocus: true });
    else onClose();
  }
```

and return `documents` with the rest: `return { offline, ticket: shown, notFound, error, root, docs, documents, writes, copyCode, copyLink, copyPath };`.

- [x] **Step 2: Create** `web/src/components/document/DocumentDrawer.vue`:

```vue
<script setup>
import { useId, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import SkeletonLines from '@/components/controls/SkeletonLines.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IconInfo from '@/components/icons/IconInfo.vue';
import IconX from '@/components/icons/IconX.vue';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';
import Markdown from './Markdown.vue';
import MarkdownWindow from './MarkdownWindow.vue';
import OutlineRail from './OutlineRail.vue';
import { useDocumentDrawer } from '@/composables/useDocumentDrawer.js';
import { useDocumentFile } from '@/composables/useDocumentFile.js';
import { useDocumentLabel } from '@/composables/useDocumentLabel.js';

/**
 * The document drawer: one of the ticket's documents, rendered at a reading width beside the ticket drawer, or over
 * it in a narrow window. Its header names the document and copies its path, opens the file and closes the drawer;
 * its body scrolls on its own under an outline of the document's headings.
 *
 * @typedef {Object} Props
 * @property {{ kind: string, path: string }} doc - The document shown.
 * @property {string} root - The tickets root its links resolve against.
 * @property {import('@/composables/useDrawerStack.js').StackPanel} panel - The drawer's own width.
 * @property {import('@/composables/useDrawerStack.js').StackPanel} margin - The reading margin to its right.
 * @property {boolean} cover - Whether it covers the ticket drawer, in a narrow window or on a phone.
 * @property {number} finalWidth - The width its content keeps while the drawer opens or closes beside the ticket.
 * @property {boolean} focusOnOpen - Whether the heading takes the focus when the drawer mounts.
 */

/** @type {Props} */
const props = defineProps({
  doc: { type: Object, required: true },
  root: { type: String, default: '' },
  panel: { type: Object, required: true },
  margin: { type: Object, required: true },
  cover: { type: Boolean, default: false },
  finalWidth: { type: Number, default: 0 },
  focusOnOpen: { type: Boolean, default: false },
});

const id = useId();
const body = useTemplateRef('body');
const title = useTemplateRef('title');
const { kind, fileName, icon, fileUrl, copyPath } = useDocumentLabel(() => props.doc);
const { text, failure, loading } = useDocumentFile(() => props.doc, { body, title, focus: props.focusOnOpen });
const { close } = useDocumentDrawer();
</script>

<template>
  <DrawerPanel
    tag="section"
    class="dk-document-drawer"
    :class="{ cover }"
    role="region"
    :aria-labelledby="id"
    :style="{ '--dk-document-final': `${finalWidth}px` }"
    :panel="panel"
    label="Resize the document panel"
    :margin="margin"
    :handles="!cover"
  >
    <div class="dk-document-clip">
      <div class="grabber"></div>
      <div class="drawer-head dk-document-head">
        <component :is="icon" class="dk-document-kind" />
        <h2 :id="id" ref="title" class="dk-document-title" tabindex="-1">
          <span class="kind">{{ kind }}</span
          ><span class="file-name">{{ fileName }}</span>
        </h2>
        <CopyButton class="sm" title="Copy file path" :aria-label="`Copy the path of ${fileName}`" :copy="copyPath" />
        <Button
          icon-only
          :href="fileUrl"
          target="_blank"
          rel="noopener"
          :aria-label="`Open ${fileName} in a new tab`"
          title="Open file"
        >
          <IconExternalLink />
        </Button>
        <Button
          icon-only
          class="dk-document-close"
          :aria-label="`Close the ${doc.kind}`"
          title="Close (Esc)"
          @click="close({ returnFocus: true })"
        >
          <IconX />
        </Button>
      </div>
      <OutlineRail :scroller="body" />
      <div ref="body" class="drawer-body dk-document-body">
        <Transition name="dk-document-swap" mode="out-in">
          <div :key="doc.path">
            <SkeletonLines v-if="loading" aria-label="Loading the document" title />
            <p v-else-if="failure" class="info-note warning" role="alert">
              <IconInfo /><span>{{ failure.message }} {{ failure.hint }}</span>
            </p>
            <template v-else-if="text !== null">
              <article v-if="text.trim()" class="dk-reading" :data-kind="doc.kind">
                <Markdown :source="text" :path="doc.path" :root="root" />
              </article>
              <MarkdownWindow v-else>This file is empty.</MarkdownWindow>
            </template>
          </div>
        </Transition>
      </div>
    </div>
  </DrawerPanel>
</template>

<style scoped>
/* The document drawer: right of the ticket drawer it is part of, as wide as the stack's document width, with the
   same surface and header height. Covering the ticket, it takes the ticket drawer's own box. */
.dk-document-drawer.dock-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 100%;
  width: var(--dk-document-w);
  z-index: 1;
}
.dk-document-drawer.cover.dock-panel {
  left: 0;
  right: 0;
  width: auto;
  z-index: 4;
}
.dk-document-clip {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dk-document-drawer .grabber {
  display: none;
}
.dk-document-drawer .dk-document-head {
  min-height: 55px;
  flex-shrink: 0;
  gap: 6px;
  padding: 0 10px 0 18px;
}
.dk-document-kind {
  flex-shrink: 0;
  color: var(--text-dim);
}
.dk-document-title {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 9px;
  margin: 0 4px 0 3px;
  font-family: var(--font-sans);
  font-size: var(--fs-md);
  font-weight: 600;
  line-height: 1.3;
  color: var(--text);
}
.dk-document-title .file-name {
  min-width: 0;
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-document-title:focus {
  outline: none;
}
.dk-document-title:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
  border-radius: var(--radius-xs);
}

/* The reading surface: the board's body size, about 70 characters to the line, scrolling on its own */
.dk-document-drawer .dk-document-body {
  flex: 1;
  overflow-y: auto;
  padding: 30px clamp(22px, 6%, 40px) 56px;
  scrollbar-gutter: stable;
}
.dk-document-drawer .dk-outline + .dk-document-body {
  padding-left: max(34px, clamp(22px, 6%, 40px));
}
.dk-reading {
  max-width: 66ch;
  margin: 0 auto;
}
.dk-reading :deep(.dk-md) {
  font-size: var(--fs-base);
  line-height: 1.7;
}
.dk-reading :deep(.dk-md h1) {
  font-size: var(--fs-title-lg);
  line-height: 1.2;
  color: var(--heading);
  margin: 0 0 12px;
}
.dk-reading :deep(.dk-md h2) {
  font-size: 21px;
  line-height: 1.25;
  color: var(--heading);
  margin: 36px 0 8px;
}
.dk-reading :deep(.dk-md h3) {
  font-size: var(--fs-title-sm);
  line-height: 1.3;
  color: var(--heading);
  margin: 26px 0 6px;
}
.dk-reading :deep(.dk-md :is(h1, h2, h3)) {
  scroll-margin-top: 16px;
}
.dk-reading :deep(.dk-md :is(p, ul, ol, pre, table)) {
  margin: 0 0 14px;
}
.dk-reading :deep(.dk-md :is(ul, ol)) {
  padding-left: 22px;
}
.dk-reading :deep(.dk-md li + li) {
  margin-top: 6px;
}
.dk-reading :deep(.dk-md pre) {
  font-size: 13px;
  line-height: 1.55;
  padding: 12px 14px;
}
.dk-reading :deep(.dk-md table) {
  font-size: var(--fs-md);
  line-height: 1.5;
}
.dk-reading :deep(.dk-md :is(th, td)) {
  padding: 6px 10px;
  vertical-align: top;
}

/* Opening or closing beside the ticket: the widths glide in the ticket drawer while this one lays out its content at
   its final width against its right edge, so nothing reflows, and hides its handles. The header, then the body, fade
   in once the drawer is in place; closing fades them out at once. */
.dk-document-drawer:is(.dk-document-opening, .dk-document-closing) {
  overflow: hidden;
}
.dk-document-drawer:not(.cover):is(.dk-document-opening, .dk-document-closing) .dk-document-clip {
  left: auto;
  width: var(--dk-document-final);
}
.dk-document-drawer:is(.dk-document-opening, .dk-document-closing) :deep(.dk-resize-handle) {
  display: none;
}
.dk-document-head,
.dk-document-body,
.dk-document-clip .dk-outline {
  transition: opacity 200ms var(--ease-out);
}
.dk-document-body,
.dk-document-clip .dk-outline {
  transition-delay: 70ms;
}
.dk-document-opening :is(.dk-document-head, .dk-document-body, .dk-outline) {
  opacity: 0;
  transition: none;
}
.dk-document-closing :is(.dk-document-head, .dk-document-body, .dk-outline) {
  opacity: 0;
  transition: opacity 80ms var(--ease);
}
/* Another document: only the content fades out and back in */
.dk-document-swap-enter-active,
.dk-document-swap-leave-active {
  transition: opacity 90ms var(--ease);
}
.dk-document-swap-enter-from,
.dk-document-swap-leave-to {
  opacity: 0;
}
</style>
```

- [x] **Step 3: The ticket drawer holds the document drawer.** In `web/src/components/ticket/ItemDetail.vue`: add `import DocumentDrawer from '@/components/document/DocumentDrawer.vue';`, change `import { useTemplateRef } from 'vue';` to `import { computed, useTemplateRef } from 'vue';`, add `documents` to the names taken from `useTicketPanel(...)`, and replace `const stack = useDrawerStack({ code: '', open: false });` with:

```js
const shownCode = computed(() => shown.value?.code ?? '');
const documentOpen = computed(() => documents.doc.value !== null);
const stack = useDrawerStack({ code: shownCode, open: documentOpen });
```

On the `DrawerPanel` root, replace `:margin="stack.margin"` with `:margin="stack.beside.value ? null : stack.margin"` (the margin handle moves to the document drawer while it is beside the ticket). After the closing `</div>` of `.drawer-body`, before `</DrawerPanel>`, add:

```html
    <Transition
      enter-active-class="dk-document-opening"
      leave-active-class="dk-document-closing"
      :css="stack.animate.value"
      :duration="{ enter: 280, leave: 180 }"
    >
      <DocumentDrawer
        v-if="documents.doc.value"
        :doc="documents.doc.value"
        :root="root"
        :panel="stack.document"
        :margin="stack.margin"
        :cover="stack.cover.value"
        :final-width="stack.finalWidth.value"
        :focus-on-open="documents.byReader.value"
      />
    </Transition>
```

- [x] **Step 4: Reduced motion.** In `web/src/styles/app.css`, inside `@media (prefers-reduced-motion: reduce)`, add `.dk-document-drawer,` to the `animation: none !important` list, and add `.dk-document-swap-enter-active,` and `.dk-document-swap-leave-active` to the `transition: none !important` list.
- [x] **Step 5: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 6: Commit:** `git add -A web && git commit -m "feat(web): read a ticket's documents in a drawer beside it"`.

### Testing

- [x] **Unit** · `web/tests/useDocumentDrawer.test.js`: open and close through the address with filters kept, toggle, unknown doc, focus return, announcements, quiet arrival, removal. `web/tests/useDocumentLabel.test.js`: kind, file name, icons, encoded address, copy. `web/tests/useDocumentFile.test.js`: skeleton, first-load failure, switch from the top, live reload keeping scroll and text, overtaken answers, heading focus. `web/tests/useOutline.test.js`: a `[data-kind]` group.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0; `grep -rn "accordion" web/src/components/ticket web/src/components/document web/src/composables` finds nothing.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-6 (the beside-the-ticket part) and VP-7 (states and focus after adding): tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-6, VP-7)*

1. Build: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Start this repo's server: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7749 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
3. Make the scratch project: `rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/dk-reading && mkdir /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/dk-reading && cd /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/dk-reading && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && /storage/development/lioneil/diskette/diskette new "Cache the config" && /storage/development/lioneil/diskette/diskette doc ABC-0001 spec && /storage/development/lioneil/diskette/diskette doc ABC-0001 plan && /storage/development/lioneil/diskette/diskette doc ABC-0001 design`. Then fill the spec: `{ printf '# Cache the config\n\n'; for n in 1 2 3 4 5 6; do printf '## Part %s\n\n' $n; for l in 1 2 3 4 5 6 7 8; do printf 'Line %s of part %s, long enough to wrap once the drawer is at its reading width of about seventy characters.\n\n' $l $n; done; done; } > docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md`, and empty the plan: `: > docs/dev/backlog/ABC-0001/ABC-0001-plan-cache-the-config.md`.
4. Start its server from that folder: `/storage/development/lioneil/diskette/diskette serve --port 7750 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve-scratch.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve-scratch.pid`.
5. In a playwright script under `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` (Chrome at `/usr/bin/google-chrome`, headless, `reducedMotion: 'no-preference'`), add the init script `localStorage.setItem('diskette.drawer.margin', '200')`, open http://localhost:7749/board/DEV-0033 at 1440 × 900 and scroll the Documents heading into view.
6. Rows (AC1): expect two `.dk-document-row` elements, the first reading "Spec DEV-0033-spec-show-the-active-sprint-on-the-web-board.md", the second "Plan DEV-0033-plan-show-the-active-sprint-on-the-web-board.md". Each toggle has `aria-pressed="false"` and the name "Read the spec, DEV-0033-spec-show-the-active-sprint-on-the-web-board.md" (and the plan's); each row ends in a button named "Copy the path of ..."; the drawer has no `details` element.
7. Open (AC2, AC3): click the Spec row. At 130 ms, `section.dk-document-drawer` is wider than 0 and narrower than 680. At 600 ms: `aside.dk-drawer` left 160 width 480, the document drawer left 640 width 680, the margin 120 (AC4 give-way). The address holds `doc=docs%2Fdev%2Fdone%2FDEV-0033%2FDEV-0033-spec-show-the-active-sprint-on-the-web-board.md` (or the unencoded path) and no other change; focus is on `h2.dk-document-title`, which reads "Spec DEV-0033-spec-show-the-active-sprint-on-the-web-board.md"; the Spec row is `aria-pressed="true"` with the accent-soft background.
8. Header and body: the drawer has "Copy the path of DEV-0033-spec-show-the-active-sprint-on-the-web-board.md", a link named "Open DEV-0033-spec-show-the-active-sprint-on-the-web-board.md in a new tab" with `href` `/files/docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md` and `target="_blank"`, and "Close the spec". `article.dk-reading` computes `font-size: 15px` on its `.dk-md` and is at most 66ch wide. Scroll `.dk-document-body` by 2000 px: the ticket's `.drawer-body` keeps `scrollTop` 0.
9. Outline (AC10): `.dk-document-drawer nav.dk-outline` exists. Focus its rail: the popover has one group headed "Spec" with the file name and 17 heading buttons. Click "Verification Plan": the body scrolls and that item has `aria-current="location"`. The ticket drawer's own `nav.dk-outline` (a child of `aside.dk-drawer`, outside the document drawer) lists no "Spec" group.
10. Swap (AC6): click the Plan row. At 50 ms the document drawer is still 680 wide; the Plan row is pressed and the Spec row is not; the heading reads "Plan ..."; the outline's group is "Plan".
11. Markdown link (AC8): in the plan's first line, click the link "DEV-0033-spec-show-the-active-sprint-on-the-web-board.md". The drawer swaps to the spec.
12. Close (AC5): click "Close the spec". At 90 ms the document drawer is narrower than 680 and wider than 0; at 400 ms it is gone, `aside.dk-drawer` is at left 760 (the margin back at 200, AC4), focus is on the Spec row, and the address has no `doc`.
13. Click the Spec row, then press Escape: the drawer closes and focus is on the Spec row. Press Escape again: the ticket drawer closes. Reopen http://localhost:7749/board/DEV-0033, click the Spec row, then click it again: the drawer closes and focus stays on the row.
14. Resize (AC3): with the spec open, the room is full (480 + 680 + 120 = 1280), so ArrowLeft on `[aria-label="Resize the document panel"]` changes nothing. ArrowRight: 656, `localStorage['diskette.drawer.document']` is `'656'`, and the margin grows to 144. `aside.dk-drawer` has no direct "Resize the reading margin" handle; the document drawer has one. Reload: the drawer is open at once at 656 (a width sample 50 ms after load already reads 656) and focus is not on its heading. Double click the document handle: 680.
15. Give-way (VP-1): set the viewport to 1100 × 900: 480, 460, 0. To 960: 380, 420, 0. Back to 1440: 480, 680, 120.
16. Another ticket (AC8): press Ctrl+P, type `DEV-0010`, press Enter. The document drawer is gone at once and the address has no `doc`. Then open http://localhost:7749/board/DEV-0010?doc=docs%2Fdev%2Fdone%2FDEV-0010%2FDEV-0010-plan-sprints.md in a new page: the Plan of DEV-0010 is open at once.
17. Reduced motion (VP-6): in a context with `reducedMotion: 'reduce'`, open DEV-0033 and click the Spec row: 30 ms later the document drawer is already 680 wide. Click "Close the spec": 30 ms later it is gone.
18. Live update (VP-3): open http://localhost:7750/board/ABC-0001. The rows read Spec, Plan, Design in that order. Open the Spec and set `.dk-document-body` `scrollTop` to 200. Run `printf '\n## Added from the terminal\n\nA line written while the drawer was open.\n' >> /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/dk-reading/docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md`. Within 3 seconds the drawer shows "Added from the terminal" and `scrollTop` is 200 within 2 px.
19. Empty file: click the Plan row: "This file is empty.".
20. Removal: click the Design row, then run `rm /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/dk-reading/docs/dev/backlog/ABC-0001/ABC-0001-design-cache-the-config.md`. Within 3 seconds the drawer closes, the address has no `doc`, and `p[aria-live="polite"]` reads "Closed the design: its file was removed".
21. Loading and failure: route `**/files/**` with a 1 second delay and click the Spec row: `.dk-skeleton-lines` shows first. Route `**/files/**` to fulfil status 500 and reopen the Spec: a `.info-note.warning[role="alert"]` shows.
22. Adding a document (VP-7): click "Add document", type `notes` in the new kind field and press Enter. A "Notes" row appears with the focus on its toggle, and no document drawer opens.
23. Empty state (VP-7): open http://localhost:7749/board/DEV-0022: the Documents section reads "No spec yet.".
24. Dark theme: with the init script `localStorage.setItem('diskette.theme', 'dark')`, open DEV-0033's spec at 1440 px and save `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/document-dark-1440.png`; compare with the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0049/progress/mockup/index.html` in dark.
25. Expect no page errors and no console errors throughout.
26. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid) $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve-scratch.pid) && rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/dk-reading`.

---

## Phase 3: Cover and phone

In a window narrower than 940 px and on a phone, the open document covers the ticket drawer with a back button, the ticket under it is inert, and the drawer is revealed from the right edge. Testable alone at 900 px and 390 px.

### Task 8: The focus trap skips inert controls

**Files:**
- Modify: `web/src/composables/useFocusTrap.js:15`
- Test: `web/tests/useFocusTrap.test.js`

**Interfaces:**
- Consumes: `useFocusTrap(container: MaybeRefOrGetter<HTMLElement|null>, active: MaybeRefOrGetter<boolean>)`.
- Produces: no new exports; controls inside an `[inert]` element are left out of the Tab cycle.

- [x] **Step 1: Write the failing test.** Append to `web/tests/useFocusTrap.test.js` (its `byId` and `tab` helpers are at the top of the file):

```js
// A document covering the ticket drawer: the ticket's controls are inert, so Tab cycles through the document's.
describe('a document covering the ticket', () => {
  let scope;

  beforeEach(() => {
    document.body.innerHTML = `
      <aside id="drawer">
        <div inert><button id="t1">t1</button><button id="t2">t2</button></div>
        <section><button id="c1">c1</button><button id="c2">c2</button></section>
      </aside>`;
    scope = effectScope();
    scope.run(() =>
      useFocusTrap(
        () => byId('drawer'),
        () => true,
      ),
    );
  });

  afterEach(() => scope.stop());

  it('wraps Tab and Shift+Tab inside the document, past the inert ticket', () => {
    byId('c2').focus();
    tab();
    expect(document.activeElement).toBe(byId('c1'));
    tab(true);
    expect(document.activeElement).toBe(byId('c2'));
  });
});
```

- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npm test -- tests/useFocusTrap.test.js` → FAIL (focus goes to `t1`).
- [x] **Step 3: Skip inert controls.** In `web/src/composables/useFocusTrap.js`, replace the two lines:

```js
    // Enabled and rendered, in document order. offsetParent is null for display: none.
    return [...el.querySelectorAll(SEL)].filter((n) => !n.disabled && n.offsetParent !== null);
```

with:

```js
    // Enabled, rendered and reachable, in document order. offsetParent is null for display: none, and a control
    // inside an inert element, such as the ticket under a covering document, cannot take the focus.
    return [...el.querySelectorAll(SEL)].filter((n) => !n.disabled && n.offsetParent !== null && !n.closest('[inert]'));
```

- [x] **Step 4: Run it, watch it pass:** same command → PASS (3 tests).
- [x] **Step 5: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 6: Commit:** `git add -A web && git commit -m "fix(web): leave inert controls out of the focus trap"`.

### Task 9: Covering the ticket, and the phone sheet

**Files:**
- Create: `web/src/components/icons/IconArrowLeft.vue`
- Modify: `web/src/components/document/DocumentDrawer.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`

**Interfaces:**
- Consumes: `useDrawerStack(...) -> { cover: ComputedRef<boolean> }`; `useDocumentDrawer() -> { close({ returnFocus }) }`.
- Produces: `DocumentDrawer` gains the prop `code: string` (the ticket's code, which the back button names).

- [x] **Step 1: Create** `web/src/components/icons/IconArrowLeft.vue`:

```vue
<!-- Lucide "arrow-left", https://lucide.dev/icons/arrow-left -->
<template>
  <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
</template>
```

- [x] **Step 2: The back button.** In `web/src/components/document/DocumentDrawer.vue`: add `import IconArrowLeft from '@/components/icons/IconArrowLeft.vue';`; add to the JSDoc `@property {string} code - The ticket's code, which the back button names.` and to `defineProps` `code: { type: String, required: true },`; make the header start with:

```html
        <Button
          v-if="cover"
          icon-only
          class="dk-document-back"
          :aria-label="`Back to ${code}`"
          :title="`Back to ${code}`"
          @click="close({ returnFocus: true })"
        >
          <IconArrowLeft />
        </Button>
```

and add `v-if="!cover"` to the "Close the ..." button.

- [x] **Step 3: Cover and phone styles.** In the same file's `<style scoped>`, after the `.dk-document-drawer.cover.dock-panel` rule, add:

```css
.dk-document-drawer.cover.dock-panel {
  box-shadow: var(--shadow-panel);
}
/* Covering the ticket, and on a phone: revealed from the right edge over the ticket, and hidden back towards it */
.dk-document-drawer.cover.dk-document-opening {
  animation: dk-document-reveal 280ms var(--ease-out);
}
.dk-document-drawer.cover.dk-document-closing {
  animation: dk-document-hide 180ms var(--ease) forwards;
}
@keyframes dk-document-reveal {
  from {
    clip-path: inset(-24px -24px -24px 100%);
  }
  to {
    clip-path: inset(-24px -24px -24px 0);
  }
}
@keyframes dk-document-hide {
  from {
    clip-path: inset(-24px -24px -24px 0);
  }
  to {
    clip-path: inset(-24px -24px -24px 100%);
  }
}
/* Covering the ticket, the header starts with a back button in place of the close button at its end */
.dk-document-back {
  margin-left: -8px;
}
```

and at the end of the block:

```css
@media (max-width: 760px) {
  /* On a phone the document is a sheet over the ticket's sheet, in the same place and with the same corners */
  .dk-document-drawer.dock-panel {
    border-left: 0;
    border-radius: inherit;
    box-shadow: none;
  }
  .dk-document-clip {
    border-radius: inherit;
  }
  .dk-document-drawer .grabber {
    display: block;
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--border-strong);
    margin: 8px auto 0;
    flex-shrink: 0;
  }
  .dk-document-drawer .dk-document-head {
    min-height: 46px;
  }
  .dk-document-drawer .dk-document-body {
    padding: 18px 18px calc(28px + env(safe-area-inset-bottom));
  }
  .dk-reading :deep(.dk-md h1) {
    font-size: var(--fs-title);
  }
}
```

- [x] **Step 4: The ticket under the cover.** In `web/src/components/ticket/ItemDetail.vue`: on the `DrawerPanel` root add `:handles="!stack.cover.value"`; wrap the ticket's own content (the `.grabber`, the `.drawer-head`, the `OutlineRail` and the `.drawer-body`, everything before the `<Transition>`) in:

```html
    <div class="dk-ticket-view" :inert="stack.cover.value">
      ...
    </div>
```

add `:code="code"` to `<DocumentDrawer>`, and add to the styles:

```css
/* The ticket's own content, which turns inert while a document covers it. It draws no box of its own. */
.dk-ticket-view {
  display: contents;
}
```

- [x] **Step 5: Checks:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` → each exits 0.
- [x] **Step 6: Commit:** `git add -A web && git commit -m "feat(web): cover the ticket drawer with the document in a narrow window and on a phone"`.

### Testing

- [x] **Unit** · `web/tests/useFocusTrap.test.js`: Tab and Shift+Tab wrap inside the document past the inert ticket; the existing dialog cases stay green.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0.
- [x] **Verification** · Spec VP-5, VP-6 (cover part), VP-7 (390 px layout): tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-5, VP-6, VP-7)*

1. Build: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Start the server: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7749 > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.log 2>&1 & echo $! > /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid`.
3. In a playwright script under `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/` (Chrome at `/usr/bin/google-chrome`, headless, `reducedMotion: 'no-preference'`), add the init script `localStorage.setItem('diskette.drawer.margin', '200')` (the positions below assume a 200 px margin), open http://localhost:7749/board/DEV-0033 at 900 × 900 and click the Spec row.
4. At 100 ms, the document drawer's computed `clip-path` is an inset with a left value above 0 (the reveal is running). At 500 ms: `section.dk-document-drawer` covers `aside.dk-drawer` inside its 1 px left border (at 900 px: the drawer at left 220, width 480; the document at left 221, width 479), the header starts with an icon button whose accessible name is "Back to DEV-0033", there is no "Close the spec" button, the drawer has no `.dk-resize-handle`, and `.dk-ticket-view` has the `inert` attribute.
5. Press Tab ten times: `document.activeElement` stays inside `section.dk-document-drawer` each time.
6. Click "Back to DEV-0033": at 300 ms the drawer is gone, focus is on the Spec row, and `.dk-ticket-view` is no longer inert. Open the spec again and press Escape: the same result.
7. Widen the window to 1440 with the spec open: the drawer moves beside the ticket at 680 px with a close button. Narrow it to 900: it covers again.
8. Set the viewport to 390 × 844 and open http://localhost:7749/board/DEV-0033, scroll to the Documents section, tap the Spec row. The document is a sheet with the ticket sheet's box (its `getBoundingClientRect` within 1 px of the ticket sheet's, inside its top border), a grabber, "Back to DEV-0033", no outline rail, and `document.documentElement.scrollWidth` at most 390. Tap the back button: the ticket sheet shows with focus on the Spec row.
9. In a context with `reducedMotion: 'reduce'` at 900 px, click the Spec row: 30 ms later the drawer covers the ticket with no `clip-path` animation running (`getAnimations()` on it is empty).
10. With `localStorage.setItem('diskette.theme', 'dark')`, save `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/document-dark-390.png` and `/tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/pw/document-light-900.png`; compare with the mockup at the same widths.
11. Expect no page errors and no console errors.
12. Cleanup: `kill $(cat /tmp/claude-1000/-storage-development-lioneil-diskette/0866b3d0-b3dc-4a14-8166-f9128bf92b1d/scratchpad/serve.pid)`.


---

## User Testing Guide

*Rehearsed 2026-11-01: driven end to end, 5 steps corrected.*
*Needs you: Setup step 3 (a browser with DevTools device mode and reduced motion emulation), and Walkthrough step 17 (a second device on your network), optional.*

### Setup

1. Build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project for the live checks: `rm -rf /tmp/dk-reading && mkdir /tmp/dk-reading && cd /tmp/dk-reading && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && /storage/development/lioneil/diskette/diskette new "Cache the config" && /storage/development/lioneil/diskette/diskette doc ABC-0001 spec && /storage/development/lioneil/diskette/diskette doc ABC-0001 plan && /storage/development/lioneil/diskette/diskette doc ABC-0001 design`, then `{ printf '# Cache the config\n\n'; for n in 1 2 3 4 5 6; do printf '## Part %s\n\n' $n; for l in 1 2 3 4 5 6 7 8; do printf 'Line %s of part %s, long enough to wrap once the drawer is at its reading width of about seventy characters.\n\n' $l $n; done; done; } > /tmp/dk-reading/docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md` and `: > /tmp/dk-reading/docs/dev/backlog/ABC-0001/ABC-0001-plan-cache-the-config.md`.
3. Use a Chromium browser with DevTools open: device mode for 900 px and 390 px widths, and the Rendering panel (DevTools menu, More tools, Rendering) → "Emulate CSS media feature prefers-reduced-motion".
4. In one terminal, serve this repo in the foreground: `cd /storage/development/lioneil/diskette && ./diskette serve --port 7700`.

### Walkthrough *(covers VP-1 to VP-7)*

1. Open http://localhost:7700/board/DEV-0033 in a window 1440 px wide. In the Documents section, two rows read "Spec DEV-0033-spec-show-the-active-sprint-on-the-web-board.md" and "Plan DEV-0033-plan-show-the-active-sprint-on-the-web-board.md", each with a copy button at its end, and no chevrons.
2. Click the Spec row. The document drawer grows in from the margin's edge while the ticket drawer slides left, in about a quarter second. The address ends with `?doc=` followed by the spec's path, `docs/dev/done/DEV-0033/DEV-0033-spec-show-the-active-sprint-on-the-web-board.md`. The Spec row is tinted with the accent. Lines read at about 70 characters.
3. Hover the left gutter of the document: the outline lists the spec's headings under "Spec". Pick "Verification Plan": the document scrolls there. Scroll the document: the ticket beside it does not move.
4. Click the Plan row: the content changes with a short crossfade, no slide; the Plan row is now the tinted one. In the plan's first line, click the spec's file name link: the spec comes back.
5. Drag the document drawer's left edge to make it narrower, then reload the page: the spec reopens at once at the new width. Double click the edge: back to 680 px.
6. Press Escape: the drawer slides closed and focus is on the Spec row. Press Escape again: the ticket closes. Reopen DEV-0033, click the Spec row, then click it again: the drawer closes and focus stays on the row.
7. Narrow the window to about 1100 px with the spec open: the margin is gone and the document is narrower. Widen it again: the margin returns.
8. Switch the device toolbar to 900 px wide and open the spec: it covers the ticket drawer with a reveal from the right, starts with a back arrow (named "Back to DEV-0033"), and Tab stays inside it. Click the back arrow: the ticket shows with focus on the Spec row.
9. Switch to 390 px, open DEV-0033 and tap the Spec row: the document is a sheet over the ticket's sheet with a back button. Tap back: the ticket sheet, with focus on the Spec row. The page never scrolls sideways.
10. Back at 1440 px, turn on reduced motion emulation, open and close the spec: the drawers change place at once. Turn the emulation off.
11. Open http://localhost:7700/board/DEV-0022: the Documents section reads "No spec yet.".
12. Open DEV-0033's spec, then press Ctrl+P, type `DEV-0010` and press Enter: the document drawer is gone. Paste http://localhost:7700/board/DEV-0010?doc=docs%2Fdev%2Fdone%2FDEV-0010%2FDEV-0010-plan-sprints.md into the address bar: DEV-0010's plan opens.
13. Switch to dark in Settings and look over the open drawer and the selected row: text and tint read clearly. Compare with the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0049/progress/mockup/index.html#/board/DEV-0004` set to dark, with its Spec row clicked to open the document drawer.
14. Stop the server with Ctrl+C. In the same terminal, serve the scratch project: `cd /tmp/dk-reading && /storage/development/lioneil/diskette/diskette serve --port 7701`, and open http://localhost:7701/board/ABC-0001. Open the Spec and scroll a little. In a second terminal run `printf '\n## Added from the terminal\n\nA line written while the drawer was open.\n' >> /tmp/dk-reading/docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md`: within a couple of seconds the new section appears and the scroll position stays.
15. Click the Plan row: "This file is empty.". Click the Design row, then run `rm /tmp/dk-reading/docs/dev/backlog/ABC-0001/ABC-0001-design-cache-the-config.md`: the drawer closes on its own.
16. Click "Add" beside the Documents heading, type `notes` and press Enter: a Notes row appears with the focus on it, and nothing opens.
17. Optional, needs a second device: stop the server, run `cd /storage/development/lioneil/diskette && ./diskette serve --host <this machine's LAN address> --port 7700` (without `--allow-writes`), and open the address it prints on the other device. Documents open and close the same way, and no "Add document" button shows.

### Cleanup

1. Press Ctrl+C in the server's terminal.
2. `rm -rf /tmp/dk-reading`.
