# Show the epic, sprint and code as breadcrumbs in the drawer header

Feature plan. One phase, three tasks: the building blocks (`List` row, `TypeGlyph` `disabled`, `openOnArrow`, `SlideGroup`), the breadcrumbs in the header with their shortcuts, and Sprint and Parent leaving the fields row.

## Code grounding

- Create: `web/src/components/containers/SlideGroup.vue`: a sideways scroller with a hidden scrollbar and edge fades.
- Create: `web/src/composables/useSlideGroup.js`: whether there is more to scroll at the start and at the end.
- Create: `web/src/components/ticket/TicketBreadcrumbs.vue`: the Epic › Sprint › Code crumbs in the drawer header.
- Create: `web/src/composables/useTicketBreadcrumbs.js`: the crumbs' labels, links, menus and picks.
- Modify: `web/src/components/containers/List.vue`: a `direction` prop (`column`, the default, or `row`).
- Modify: `web/src/components/ticket/TypeGlyph.vue`: a `disabled` prop that draws the glyph in `--text-dim`.
- Modify: `web/src/composables/useDropMenu.js` (`triggerKeydown`), `web/src/components/containers/DropMenu.vue` and `web/src/components/ticket/FieldChip.vue`: an `openOnArrow` prop.
- Modify: `web/src/components/ticket/ItemDetail.vue`, the `DrawerHeader`'s `TypeGlyph` and `.item-detail-code`: `TicketBreadcrumbs` once the ticket is shown, the code alone while it loads.
- Modify: `web/src/composables/useShortcutTable.js` (the `drawer` group's rows) and `web/src/composables/useDrawerShortcuts.js` (`actions`, a `crumbs` ref).
- Modify: `web/src/composables/useTicketFields.js` (`OPTIONAL`, `ADD_LABEL`, `ADD_ICON`, `CHIP`, `menus`, `late`, `pick`, `add`, `offered`) and `web/src/components/ticket/TicketMeta.vue` (the `v-for` chip's `#prepend` and `to`, the `late` DropMenu).
- Test: `web/tests/List.test.js`, `web/tests/TypeGlyph.test.js` (new), `web/tests/useDropMenu.test.js`, `web/tests/useSlideGroup.test.js` (new), `web/tests/useTicketBreadcrumbs.test.js` (new), `web/tests/useDrawerShortcuts.test.js`, `web/tests/useTicketFieldsOpen.test.js`.

## Confidence notes

- The crumbs are `FieldChip`s (`web/src/components/ticket/FieldChip.vue`): its `items` branch is a DropMenu with a `Button` trigger carrying `aria-haspopup="menu"`, `aria-keyshortcuts` and the `label (shortcut)` tooltip; its `to` branch is a link; its `readOnly && !to` branch is a `span`. `TicketStatus.vue` uses it the same way in the header with `variant="ghost"` and exposes `open()` through `useFieldChip`'s trigger click. Rejected: hand-built crumb buttons, which would copy FieldChip's markup.
- The epic menu mirrors today's `menus.parent` in `useTicketFields.js` (an `#open` row with `IconExternalLink` and `role: 'menuitem'`, the epics other than the ticket, then the empty choice, marked with `mark`), with "No parent" renamed "No epic". The sprint menu reuses `sprintItems` from `web/src/composables/useFieldMenus.js`.
- Saves go through `useFieldSave(ticket, writes).pick(field, key)` (`web/src/composables/useFieldSave.js`), whose `SAID` table already has the parent and sprint toasts.
- `/board?sprint[0]=SPRINT-0005` is the query `buildQuery` in `web/src/composables/useFilterQuery.js` writes (`${key}[${i}]`) and `useFilterUrl.js` parses on `/board` routes.
- `triggerKeydown` in `useDropMenu.js` returns at once for a menu whose role is not `menuitemradio`; Alt+Down already opens a radio menu with `show(e.currentTarget)`. `openOnArrow` adds plain Down to that and stops the step.
- `List.vue`'s gap classes set `display: flex; flex-direction: column`; the row direction is a new class that sets `flex-direction: row`.
- No helper for scroll fades exists in `web/src` (searched for `more-start`, `scrollFade`, `useOverflow`); the mockup's `watchCrumbs` in DEV-0060's `progress/mockup/index.html` is the reference.
- A read-only board needs another device or the machine's LAN address: `diskette serve --host <LAN address>` without `--allow-writes`, opened at that address, gives `can_write: false`.
- Untested here: nothing was run while planning.

## Global Constraints

- Approved visible changes (2026-11-10, the mockup under DEV-0060's `progress/mockup/`): the header reads Epic › Sprint › Code with an icon before each crumb; the type glyph moves into the code crumb at 16 px (`size="default"`, today 14 px); the code turns from `--text-dim` to `--text`; "No epic" and "No sprint" are dim when unset; the crumbs scroll sideways in the header's spare width with edge fades; the Sprint and Parent chips and their Add entries leave the fields row. Read-only crumbs hover with the ghost `--hover`, no underline. Any other visible difference is a regression.
- Exact strings: nav `aria-label` "Ticket location"; crumb labels `Epic: DEV-0017, Plan and track sprints on the web board`, `Epic: none`, `Sprint: SPRINT-0005, Sprint reports`, `Sprint: none`; placeholders "No epic", "No sprint"; menu rows `Open DEV-0017`, `Show SPRINT-0005 on the board`, "No epic"; shortcut rows "Change the sprint" (`S`) and "Change the epic" (`Shift+E`); copy button title "Copy code" and `aria-label` "Copy the ticket code".
- Prop names follow Vuetify: `direction`, `disabled`, `openOnArrow`.
- Lessons from `CLAUDE.md`, in every brief:
  - A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
  - When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
  - Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
  - Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it.
  - A claim that the code "already does X", in a spec, shape or brief, cites the file and the function that does it.
  - A brief lists every visible change the user approved; any other visible difference is a regression to fix.
  - Servers run in the foreground and are stopped before the agent finishes; none is left running.
- Coding standards: `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/`. Each `defineProps` key has a JSDoc comment; class names are whole words prefixed with the component's name; layout comes from `Flex`, `Block`, `List` and `ListItem` props.
- Commits: Conventional Commits subject only, no trailer and no attribution of any kind, and no ticket code, plan or AC wording in source, tests or commit messages.

## Phase 1: Breadcrumbs in the drawer header

### Task 1: The building blocks

**Kind:** core (`useSlideGroup`'s edge rule and the menu's key handling decide behaviour)
**Breaking cases:** a scroller 1 px short of its end (scrollLeft 179.4 of 180 overflow) must still read as at the end (targets the 1 px tolerance for fractional scroll positions); Home or End on a closed `openOnArrow` menu must emit no step (targets the step branch running before the new check).

**Files:**
- Modify: `web/src/components/containers/List.vue`
- Modify: `web/src/components/ticket/TypeGlyph.vue`
- Modify: `web/src/composables/useDropMenu.js`, `web/src/components/containers/DropMenu.vue`, `web/src/components/ticket/FieldChip.vue`
- Create: `web/src/components/containers/SlideGroup.vue`, `web/src/composables/useSlideGroup.js`
- Test: `web/tests/List.test.js`, `web/tests/TypeGlyph.test.js`, `web/tests/useDropMenu.test.js`, `web/tests/useSlideGroup.test.js`

**Interfaces:**
- Produces: `List` prop `direction: 'column' | 'row'` (default `'column'`); `TypeGlyph` prop `disabled: boolean` (default false); `DropMenu` and `FieldChip` prop `openOnArrow: boolean` (default false); `useSlideGroup(scroller: Ref<HTMLElement | null>) => { moreStart: Ref<boolean>, moreEnd: Ref<boolean> }`; `SlideGroup` with a default slot.

- [x] **Step 1: `List` direction.** Add `direction` with a JSDoc comment and the type `'column' | 'row'`. With `direction="row"` the root carries `list-direction-row`, styled `display: flex; flex-direction: row;` inside `:where()` like the gap classes. Test in `List.test.js`: `it('lays out a row when direction is row')` expects the class `list-direction-row`; the existing tests keep passing.
- [x] **Step 2: `TypeGlyph` disabled.** Add `disabled`; when set, the root carries `type-glyph-disabled` (`color: var(--text-dim)`) in place of the type's color class. New `web/tests/TypeGlyph.test.js`, mounting as `Toolbar.test.js` does: `it('draws the type color')` (`ticketType: 'epic'` has `type-glyph-epic`) and `it('draws the glyph dim when disabled')` (`type-glyph-disabled` and no `type-glyph-epic`).
- [x] **Step 3: `openOnArrow`.** In `useDropMenu.js`, `triggerKeydown` becomes:

```js
const triggerKeydown = (e) => {
  if (props.role !== 'menuitemradio' || isOpen.value || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.altKey || props.openOnArrow) {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    show(e.currentTarget);
    return;
  }
  // ...the step branch as today
};
```

  With `openOnArrow`, Up, Home and End fall into the first `if` and return, so they never step. Add `openOnArrow` to the `props` JSDoc type of `useDropMenu`. `DropMenu.vue` declares `openOnArrow: { type: Boolean, default: false }` with a comment ("Whether Down on the closed trigger opens the menu, and the arrows do not step the choice"); `FieldChip.vue` declares the same prop and binds `:open-on-arrow="openOnArrow"` on its DropMenu. Tests in `useDropMenu.test.js`, following the file's existing trigger tests: `it('opens a radio menu on Down with openOnArrow')` and `it('emits no step for Up, Down, Home or End with openOnArrow')`. Show each can fail by removing `|| props.openOnArrow`, running, and restoring.
- [x] **Step 4: `useSlideGroup`.** `useSlideGroup(scroller)` returns `moreStart` and `moreEnd` refs, false at first. An `update()` sets `moreStart = el.scrollLeft > 1` and `moreEnd = el.scrollLeft + el.clientWidth < el.scrollWidth - 1`. It runs on mount, on the scroller's `scroll` event (passive) and from a `ResizeObserver` on the scroller and its first element child; listeners and the observer go on scope dispose. Watch the ref so a scroller that mounts later is wired. New `web/tests/useSlideGroup.test.js` with a host component and an element whose `scrollLeft`, `clientWidth` and `scrollWidth` are set with `Object.defineProperty` (happy-dom does no layout; stub `ResizeObserver` when absent): at 0 of 300 wide in 120 → `moreStart` false, `moreEnd` true; after a `scroll` event at 60 → both true; at 179.4 → `moreStart` true, `moreEnd` false; content that fits (scrollWidth 120) → both false.
- [x] **Step 5: `SlideGroup`.** A container atom: `Block.slide-group` with `:data-more-start` and `:data-more-end` from `useSlideGroup`, holding `Block.slide-group-scroller` (the scroller ref, `overflow-x: auto`, `scrollbar-width: none`, `::-webkit-scrollbar { display: none }`, `padding: 4px 2px; margin: -4px -2px` so the focus ring is not clipped) around the default slot. `.slide-group` is `position: relative; min-width: 0`; its `::before` (left, `linear-gradient(to right, var(--surface), transparent)`) and `::after` (right, `to left`) are 28 px wide, `pointer-events: none`, `z-index: 1`, `opacity: 0` with `transition: opacity var(--dur-fast) var(--ease)`, and `opacity: 1` under `[data-more-start='true']::before` and `[data-more-end='true']::after`. A header comment says what it is. Covered by: `useSlideGroup.test.js` and User Testing Guide step 11.
- [x] **Step 6: Run** `cd web && npm run lint && npm run lint:rules && npx vitest run` → all pass.
- [x] **Step 7: Commit** `feat(web): add a sideways scroller, a list row, a dim type glyph and menus that open on Down`.

### Task 2: The breadcrumbs and their shortcuts

**Kind:** core (`useTicketBreadcrumbs` decides what each pick saves or opens)
**Breaking cases:** picking "Show SPRINT-0005 on the board" must navigate and save nothing (targets the `#board` key reaching `save.pick`); an epic's own ticket must get no epic menu even though other epics exist (targets the `isEpic` check).

**Files:**
- Create: `web/src/composables/useTicketBreadcrumbs.js`, `web/src/components/ticket/TicketBreadcrumbs.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`, `web/src/composables/useShortcutTable.js`, `web/src/composables/useDrawerShortcuts.js`
- Test: `web/tests/useTicketBreadcrumbs.test.js`, `web/tests/useDrawerShortcuts.test.js`

**Interfaces:**
- Consumes: `List` `direction="row"`; `TypeGlyph` `disabled`; `FieldChip` `openOnArrow`; `SlideGroup` (default slot); `useFieldMenus().mark(items, current)` and `.sprintItems(sprints, current)`; `useFieldSave(ticket, writes).pick(field, key)`; `useBoard().tickets` (`Ref<Ticket[]>`, each with `code`, `type`, `title`); `useSprints()` → `{ sprints: Ref<Sprint[]>, loadSprints() }` (each with `code`, `name`, `state`); `useTicketRoute().open(code)`; `useRouter().push(path)`; `useMeta().canWrite`.
- Produces: `useTicketBreadcrumbs(ticket: () => Detail, writes) => { isEpic, epic, sprint, menus, pick }` where `epic` and `sprint` are `ComputedRef<{ code: string, label: string, link: string | null }>`, `menus` is `ComputedRef<{ epic: MenuItem[] | null, sprint: MenuItem[] }>`, `pick: (crumb: 'epic' | 'sprint', key: string) => void`. `TicketBreadcrumbs` props `ticket` (required), `writes` (default null), `copy` (`() => Promise<boolean>`, required); exposes `open(crumb: 'epic' | 'sprint')`.

- [x] **Step 1: Tests for `useTicketBreadcrumbs`.** New `web/tests/useTicketBreadcrumbs.test.js`, mocking `useBoard`, `useSprints`, `useTicketRoute`, `vue-router` and `useFieldSave` with `vi.mock` as `useTicketFieldsOpen.test.js` mocks its modules. Board tickets: DEV-0017 (epic, "Plan and track sprints on the web board"), DEV-0094 (epic, "Migrate the web frontend to the coding style guide"), DEV-0063 (feature). Sprints: SPRINT-0004 active "Epics, Planning filters and the last of the migration", SPRINT-0005 planned "Sprint reports", SPRINT-0003 closed "Style guide migration". Tests:
  - `it('names the epic and the sprint with their titles')`: DEV-0063 with parent DEV-0017 and sprint SPRINT-0005 → `epic.label` `Epic: DEV-0017, Plan and track sprints on the web board`, `epic.link` `/board/DEV-0017`, `sprint.label` `Sprint: SPRINT-0005, Sprint reports`, `sprint.link` `/board?sprint[0]=SPRINT-0005`.
  - `it('names an unset epic and sprint as none')`: no parent, no sprint → `Epic: none`, `Sprint: none`, both links null, `epic.code` and `sprint.code` empty.
  - `it('lists Open, the other epics and No epic, with the parent chosen')`: keys `['#open', 'DEV-0017', 'DEV-0094', '']`, labels `Open DEV-0017`, `DEV-0017 Plan and track sprints on the web board`, …, `No epic`; `DEV-0017` checked.
  - `it('lists no Open row without a parent')`: first key `DEV-0017`, `''` checked.
  - `it('gives an epic no epic menu')`: ticket DEV-0017 of type epic → `isEpic` true and `menus.epic` null.
  - `it('lists Show on the board, then the planned and active sprints and No sprint')`: keys `['#board', 'SPRINT-0004', 'SPRINT-0005', '']`, first label `Show SPRINT-0005 on the board`, SPRINT-0005 checked; without a sprint the `#board` row is absent.
  - `it('opens the epic for Open and shows the sprint on the board for Show')`: `pick('epic', '#open')` calls `open('DEV-0017')`; `pick('sprint', '#board')` calls `push('/board?sprint[0]=SPRINT-0005')`; neither calls the save.
  - `it('saves parent for the epic crumb and sprint for the sprint crumb')`: `pick('epic', 'DEV-0094')` → save `pick('parent', 'DEV-0094')`; `pick('sprint', '')` → save `pick('sprint', '')`.
  Create `useTicketBreadcrumbs.js` as a stub that returns empty values, then run `cd web && npx vitest run tests/useTicketBreadcrumbs.test.js` → FAIL on the assertions (a missing module does not count).
- [x] **Step 2: `useTicketBreadcrumbs`.** Write it to pass the tests: it calls `loadSprints()`, builds `epic` and `sprint` from the ticket's `parent` and `sprint`, the menus as the tests list them (the `#open` row `{ key: '#open', label: 'Open DEV-0017', icon: IconExternalLink, role: 'menuitem' }`, the `#board` row `{ key: '#board', label: 'Show SPRINT-0005 on the board', icon: IconColumns3, role: 'menuitem' }`), and `pick` routes `#open`, `#board`, then `save.pick(crumb === 'epic' ? 'parent' : 'sprint', key)`. JSDoc on the function with `@param` and `@returns`, as `useTicketFields.js` has. Run the test file → PASS.
- [x] **Step 3: `TicketBreadcrumbs.vue`.** Build this tree:

```
SlideGroup.ticket-breadcrumbs  (:key ticket.code)
  Block (tag nav, aria-label "Ticket location")
    List (tag ol, direction row)
      ListItem
        FieldChip.ticket-breadcrumbs-crumb[.ticket-breadcrumbs-unset when no parent]
            (ref epicChip, field epic, variant ghost, label epic.label, shortcut "Shift+E", open-on-arrow,
             items: canWrite && !isEpic ? menus.epic : null, to: !canWrite ? epic.link : null,
             read-only: when it has neither items nor to, @pick pick('epic', $event))
          #prepend  TypeGlyph (ticket-type epic, size default, disabled when no parent)
          epic.code | "No epic"
      ListItem.ticket-breadcrumbs-separator (aria-hidden true)
        IconChevronRight (size small)
      ListItem
        FieldChip.ticket-breadcrumbs-crumb[.ticket-breadcrumbs-unset when no sprint]
            (ref sprintChip, field sprint, variant ghost, label sprint.label, shortcut "S", open-on-arrow,
             items: canWrite ? menus.sprint : null, to: !canWrite ? sprint.link : null,
             read-only: when it has neither items nor to, @pick pick('sprint', $event))
          #prepend  IconTimer (size small)
          sprint.code | "No sprint"
      ListItem.ticket-breadcrumbs-separator (aria-hidden true)
        IconChevronRight (size small)
      ListItem (aria-current page)
        Flex.ticket-breadcrumbs-crumb (tag span, inline, align center, gap x-small)
          TypeGlyph (ticket-type ticket.type, size default)
          ticket.code
          CopyButton (size x-small, title "Copy code", aria-label "Copy the ticket code", copy)
```

  Styles: `.ticket-breadcrumbs { flex: 1; }`; `.ticket-breadcrumbs-crumb { font-size: var(--fs-md); font-weight: 600; color: var(--text); font-variant-numeric: tabular-nums; white-space: nowrap; }`; `.ticket-breadcrumbs-unset { --field-chip-prepend-color: var(--text-dim); color: var(--text-dim); font-weight: 400; }`; `.ticket-breadcrumbs-separator { color: var(--text-dim); }`. When a class must reach FieldChip's root, check that FieldChip passes `$attrs` (`class` included) in each branch it renders. `open(crumb)` calls the chip's exposed `open()`. Expose `open`. Before adding, search `web/src` for `ticket-breadcrumbs` and `slide-group` as existing classes.
- [x] **Step 4: Header.** In `ItemDetail.vue`, replace `<TypeGlyph v-if="shown" …/>` and the `.item-detail-code` `Flex` with `<TicketBreadcrumbs v-if="shown" ref="crumbs" :ticket="shown" :writes="writes" :copy="copyCode" />` and, for loading, `<Block v-else tag="span" class="item-detail-code">{{ code }}</Block>`. `.item-detail-code` keeps `flex: 1` and its text styles. Remove the now unused imports (`TypeGlyph`, `CopyButton` if no longer used). Pass `crumbs` to `useDrawerShortcuts`.
- [x] **Step 5: Shortcuts.** In `useShortcutTable.js`'s `drawer` group, after the Edit the labels row: `{ keys: ['S'], label: 'Change the sprint', key: 's', action: 'sprint', write: true }` and `{ keys: ['Shift', 'E'], label: 'Change the epic', key: 'E', action: 'epic', write: true }`. In `useDrawerShortcuts.js`, take `crumbs` (`import('vue').Ref<{ open: (crumb: string) => void } | null>`, with its `@param` line) and add `sprint: onTicket(() => crumbs.value?.open('sprint'))` and `epic: onTicket(() => crumbs.value?.open('epic'))`. Tests in `useDrawerShortcuts.test.js`, following its existing key tests: `S` calls `open('sprint')`, `Shift+E` calls `open('epic')`, `e` still edits the description, and neither runs without write access.
- [x] **Step 6: Run** `cd web && npm run lint && npm run lint:rules && npx vitest run` → all pass.
- [x] **Step 7: Commit** `feat(web): show the epic, sprint and code as breadcrumbs in the drawer header`.

### Task 3: Sprint and Parent leave the fields row

**Kind:** peripheral (removal of markup and the code only it used)
**Breaking cases:** a ticket with points, a due date and labels unset must offer exactly Points, Due date and Labels in Add (targets an `OPTIONAL` entry left behind); the `L` key must still open the labels popover from Add on a ticket with no labels (targets `add` after the `late` branch goes).

**Files:**
- Modify: `web/src/composables/useTicketFields.js`, `web/src/components/ticket/TicketMeta.vue`
- Test: `web/tests/useTicketFieldsOpen.test.js`

**Interfaces:**
- Consumes: `useTicketFields(ticket, writes, els)` where `els` becomes `{ root, pop }`.

- [x] **Step 1: `useTicketFields.js`.** `OPTIONAL = ['points', 'due', 'labels']`; drop `sprint` and `parent` from `ADD_LABEL`, `ADD_ICON` and `CHIP`, and `sprint` and `parent` from `menus` and from its JSDoc type; remove `late`, `lateItems`, `pickLate` and their return entries and JSDoc, `els.late` and its `@param`, `offered` and its uses, the `OPEN` constant and the `#open` branch in `pick`, `sprintName`, `loadSprints()`, and the imports only these used (`IconTimer`, `IconCornerDownRight`, `IconExternalLink`, `useBoard`, `useSprints`, `useTicketRoute`, and `sprintItems` from the `useFieldMenus` destructure). `add` keeps only `showPop(field, opener)`. Update the JSDoc return description to match.
- [x] **Step 2: `TicketMeta.vue`.** Remove the `late` template ref and DropMenu, `lateItems` and `pickLate`, the `to` binding of the `v-for` chip, and its `#prepend` branches for sprint and parent (keep the due date's `IconCalendar`), and the imports they used (`IconTimer`, `IconCornerDownRight`, and `DropMenu` if unused). Pass `{ root, pop }` to `useTicketFields`.
- [x] **Step 3: Tests.** In `useTicketFieldsOpen.test.js`, drop `late` from `els` and the `useSprints` mock if nothing uses it; add `it('offers points, the due date and the labels in Add')` for a ticket with none set → `menus.add` keys `['points', 'due', 'labels']`. Covered by: that test and User Testing Guide step 10.
- [x] **Step 4: Run** `cd web && npm run lint && npm run lint:rules && npx vitest run && npm run build` → all pass.
- [x] **Step 5: Commit** `feat(web): take the sprint and the parent out of the drawer's fields`.

### Testing

- [x] **Unit** · `List.test.js` (row), `TypeGlyph.test.js` (disabled), `useDropMenu.test.js` (`openOnArrow` opens on Down, no step), `useSlideGroup.test.js` (edges at 0, 60, 179.4 of 180, and content that fits), `useTicketBreadcrumbs.test.js` (labels, links, menus, picks), `useDrawerShortcuts.test.js` (`S`, `Shift+E`), `useTicketFieldsOpen.test.js` (Add offers points, due, labels).
- [x] **Feature** · N/A: the web board has no browser test suite; the board run below drives the assembled header.
- [x] **Verification** · Spec VP-1 and VP-2: lint, lint:rules (247 pass), 118 files and 1012 tests, and the build pass; on the scratch board at 1910 px and 390 px the crumbs read `DEV-0017 › SPRINT-0005 › DEV-0063` at 13.5 px weight 600 on one centred line, the titles and `aria-keyshortcuts` match, `S` and `Shift+E` open the menus with the rows in order, picks save to the file and toast "DEV-0063 added to SPRINT-0005", "No epic" is `--text-dim` weight 400 with a dim glyph, Show on the board goes to `/board?sprint[0]=SPRINT-0004`, Open DEV-0017 opens the epic whose Epic crumb is a `span` with no menu, Up and Home do not step and Down opens, Escape returns focus to the crumb, the fields row and Add have no Sprint or Parent, and at 390 px the header is one 46 px line with 34 px crumbs, the right fade on and no page scroll. The read-only board needs another device: the server grants writes to any request from this machine, its LAN address included (`canWrite` in `internal/httpserver/server.go`).

##### Manual *(covers VP-1, VP-2)*
1. `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build` → all pass.
2. Build the CLI and a scratch board: `cd /storage/development/lioneil/diskette && go build -o /tmp/diskette ./cmd/diskette && rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --parent DEV-0017 --sprint SPRINT-0005`.
3. Serve in the foreground: `/tmp/diskette serve --port 7791`, and open http://127.0.0.1:7791/board/DEV-0063.
4. In the console: `document.querySelector('nav[aria-label="Ticket location"]').innerText` reads `DEV-0017`, `SPRINT-0005` and `DEV-0063` in that order; the Epic crumb's `title` is `Epic: DEV-0017, Plan and track sprints on the web board (Shift+E)`; the last `li` has `aria-current="page"`.
5. Press `S`: the sprint menu opens with `Show SPRINT-0005 on the board` first and SPRINT-0005 checked; pick SPRINT-0004: a toast reads `DEV-0063 added to SPRINT-0004` and the crumb reads SPRINT-0004.
6. Press `Shift+E`, pick `No epic`: the toast reads `DEV-0063 has no parent` and the crumb reads "No epic" in `--text-dim`.
7. Open http://127.0.0.1:7791/board/DEV-0017: the Epic crumb is a `span` reading "No epic"; `Shift+E` opens nothing.
8. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.

## User Testing Guide

*Rehearsed 2026-11-10: driven once in the browser by the controller, 1 step corrected and re-driven (step 13: the server grants writes to any request from this machine, so a read-only board needs a second device). Steps 1 to 11 held; the dark theme was checked on the 390 px header only.*
*Needs you: Walkthrough step 12 (both themes) and step 13 (a second device on your network, such as a phone).*

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder, give DEV-0063 the epic DEV-0017, and put it in SPRINT-0005: `rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --parent DEV-0017 --sprint SPRINT-0005`.
3. Serve it in the foreground: `/tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board/DEV-0063.

### Walkthrough *(covers VP-2)*
1. The drawer header reads `DEV-0017 › SPRINT-0005 › DEV-0063`: a purple epic glyph before DEV-0017, a timer before SPRINT-0005, and the green feature glyph before DEV-0063, which is in the text color with the copy button after it. The status, spec, more actions and close buttons stay on the right of the same line.
2. Hover the Epic crumb: the tooltip reads "Epic: DEV-0017, Plan and track sprints on the web board (Shift+E)", and a soft gray background with rounded corners appears. Hover the Sprint crumb: "Sprint: SPRINT-0005, Sprint reports (S)".
3. Click the Sprint crumb: the menu lists "Show SPRINT-0005 on the board", then SPRINT-0004 and SPRINT-0005 (checked), then "No sprint". Pick SPRINT-0004: the toast reads "DEV-0063 added to SPRINT-0004" and the crumb reads SPRINT-0004.
4. Press `S`, then pick "Show SPRINT-0004 on the board": the drawer closes and the board shows only SPRINT-0004's tickets, with the Sprint filter set and `?sprint[0]=SPRINT-0004` in the address. Open http://127.0.0.1:7791/board/DEV-0063 again.
5. Press `Shift+E`: the menu lists "Open DEV-0017", then the epics with DEV-0017 checked, then "No epic". Pick "Open DEV-0017": the drawer shows DEV-0017, whose Epic crumb is plain dim "No epic" with a dim glyph; `Shift+E` opens nothing there. Go back to DEV-0063.
6. Press `Shift+E` and pick "No epic": the toast reads "DEV-0063 has no parent" and the crumb reads "No epic", dim, with a dim glyph. Press `Shift+E` again and pick DEV-0017 to put it back.
7. Press Tab until the Epic crumb is focused; the next two Tabs go to the Sprint crumb and the copy button, each with the accent focus ring. On the Sprint crumb, Up and Home do not change the sprint, Down opens the menu, and Escape closes it with focus back on the crumb.
8. Press `?`: the Keyboard shortcuts modal lists "Change the sprint" (S) and "Change the epic" (Shift E) under "In the ticket drawer". Close it.
9. Open http://127.0.0.1:7791/board/DEV-0005, a ticket with no epic and no sprint: the crumbs read "No epic › No sprint › DEV-0005", the first two dim.
10. On DEV-0005, the fields row has no Sprint or Parent chip, and the dashed Add menu offers Points, Due date and Labels only.
11. Narrow the drawer (or the window to about 390 px): the header stays on one line, the crumbs scroll sideways with no scrollbar, a fade shows at the right edge while there is more that way, and at the left once scrolled; the page does not scroll sideways. Reopening a ticket starts the crumbs at the Epic crumb.
12. Switch to the dark theme in Settings and repeat steps 1, 2 and 9.
13. Read-only, on a second device such as a phone: stop the server, start it with `/tmp/diskette serve --port 7791 --host <this machine's LAN address>` (find it with `hostname -I`), and open `http://<LAN address>:7791/board/DEV-0063` on the other device (this machine still gets write access at that address): the Epic and Sprint crumbs are links with no menus; the Epic crumb opens DEV-0017, and the Sprint crumb opens the board filtered to SPRINT-0005 (SPRINT-0004 if step 3's change is kept).

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
