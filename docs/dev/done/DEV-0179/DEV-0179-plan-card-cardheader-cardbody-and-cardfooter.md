# Add Card, CardHeader, CardBody and CardFooter

**Goal:** add the `Card` family to `web/src/components/containers/` and build every bordered card on the board from it, with no visible change.

**Architecture:** `Card` renders a `Sheet` with a border and the card radius, and `CardHeader`, `CardBody` and `CardFooter` are its parts, split as the `Modal` family is. Each part's padding is written inside `:where()`, as `ModalBody.vue` writes its own, so a card that keeps a different padding sets it with its existing class and wins without a specificity fight. `tag` comes from a new `makeTagProps` factory, which `makeLayoutProps` spreads (the user's answer to DEV-0166's Q3, 2026-11-26).

**Tech stack:** Vue 3.5.44 single-file components with `<script setup>` and JSDoc types, Vitest with happy-dom, ESLint with the local rules in `web/eslint/rules/`.

## Global constraints

- Nothing on any page looks different. The only DOM changes allowed are the ones each task lists: `SettingsCard` gains a header element around its title and a body element with a column `Flex` inside, and `SprintGroup` gains a body element around its existing column `Flex`. The moved elements also gain the parts' classes (`card-header`, `card-body`, `card-footer`), and the lane's foot gains `flex-justify-end`, which moves nothing since the foot is as tall as its buttons. Any other difference in an element, a class, a padding or a gap is a regression.
- Source files, tests, comments and commit messages name no ticket code, phase, task, acceptance criterion or path under `docs/`. Write what the code does.
- Commit subjects are Conventional Commits with no body unless a future reader needs one, and no trailer of any kind.
- A new `Flex` that replaces markup with no gap passes `gap="none"`. No class, lint suppression or rule exception is added only to make lint pass.
- Before a new class is used, its kebab-case name is searched in `web/src`: `card-header`, `card-header-title`, `card-body` and `card-footer` were searched on 2026-11-26 and none exists.
- Prose in files has no em dash or en dash.

## Code grounding

- Create: `web/src/props/makeTagProps.js`: the `tag` prop, shared by every component that renders a chosen element.
  - Props: one key, `tag`, `{ type: String, default: 'div' }`, with the JSDoc line `/** The element to render, such as \`section\`, \`article\` or \`ul\`. */`. `makeTagProps()` takes no argument, as `makeLayoutProps()` and `makeControlProps()` take none: no component in this work changes the default, so the factory gets its argument from the first component that does.
  - Reuse: `makeLayoutProps.js` declares `tag` today, bundled with `gap`, which `Card` and `CardBody` have no use for. Vuetify 3 declares `tag` alone in `makeTagProps`, which `VCard`, `VSheet` and 47 more spread.
  - Events and docs: a JSDoc block on `makeTagProps` with `@returns {typeof tagProps} The options object to spread into defineProps.`, as `makeLayoutProps.js` has.
  - Tests: new `web/tests/makeTagProps.test.js`. Core: every component that spreads it reads this shape.
  - Layers: web only. The server, API, CLI and MCP tools have no props.
- Modify: `web/src/props/makeLayoutProps.js`: `layoutProps` keeps only `gap`, and `makeLayoutProps` returns `{ ...makeTagProps(), ...layoutProps }`.
  - Shared defaults: `tag` keeps `type: String` and `default: 'div'`, so `Flex.vue` and `Grid.vue`, the two components that spread `makeLayoutProps`, render as before. The `@returns` type becomes `ReturnType<typeof makeTagProps> & typeof layoutProps`.
  - Tests: `web/tests/makeLayoutProps.test.js` gains one case.
- Modify: `CLAUDE.md`, Code grounding check 1: the factory list gains `makeTagProps` (`tag`) and reads `makeLayoutProps` (`tag` through `makeTagProps`, `gap`); the sentence on factories with no argument names `makeTagProps`, `makeLayoutProps` and `makeControlProps`.
- Create: `web/src/components/containers/Card.vue`: a card, the bordered sheet with the card radius that every card on the board is built on.
  - Props: `...makeTagProps()`, then `bgColor`, `border` and `rounded`, which no factory declares. Each restates the type `Sheet.vue` gives it, as `Toolbar.vue` restates `bgColor`: `bgColor` is `'surface' | 'surface-2' | 'bg' | 'sidebar' | 'primary-soft'`, default `'surface'`; `border` is `boolean | 't' | 'b' | 's' | 'e'` (`[Boolean, String]`), default `true`; `rounded` is Sheet's radius scale, `'none' | 'x-small' | 'icon-x-small' | 'control' | 'small' | 'button' | 'float' | 'default' | 'dialog' | 'x-large' | 'pill'`, default `'default'`. All four pass to the `Sheet`. Then `title`, `{ type: String, default: '' }`, `/** The title of the card, which the card draws in a \`CardHeader\` before its content. */`: with a title, `Card` draws `<CardHeader :id="titleId" :title="props.title" />` before its default slot, with `titleId` from `useId()`, and gives the slot `{ titleId }` (or `undefined` with no title), as `Modal.vue` draws `ModalHeader` from its `title` (added after the whole-ticket review, finding I1). The names are Vuetify's (`VCard` takes `tag`, `border` and `rounded`; `bgColor` is the board's name for a neutral fill).
  - Reuse: `Sheet.vue` draws the surface. `Modal.vue` is the family root it mirrors: a `Sheet` with fixed surface props and the parts in its default slot.
  - Tier and composition: a molecule shaped from the `Sheet` atom, in `containers/`. It renders no native element.
  - Classes: none. The `Sheet` gives the element its classes, and `Card` has no style of its own, so `local/no-unstyled-class` has nothing to check.
  - Events and docs: no emits. A component JSDoc block: a card is a sheet with a border and the card radius; its default slot takes `CardHeader`, `CardBody` and `CardFooter` or any content; attributes such as `aria-label`, `class` or `data-*` reach the sheet's element. A JSDoc line on each prop.
  - Tests: new `web/tests/Card.test.js`. Peripheral (markup), with unit tests because the ticket asks for them.
  - Layers: web only.
- Create: `web/src/components/containers/CardHeader.vue`: the header row of a card, its title and anything in the slot.
  - Props: `title`, `{ type: String, default: '' }`, `/** The title of the card, drawn first in the row. */`. No other prop: a card that lays out its header another way gives `CardHeader` the `align`, `direction` or `gap` of `Flex`, and Vue applies a fallthrough attribute to the root component's prop of that name. On Vue 3.5.44, run on 2026-11-26, a consumer's `align="start"` on a part whose root is `h(Inner, { align: 'center' })` rendered `align-start`, and both classes were kept.
  - Reuse: `ModalHeader.vue` is the part it mirrors: a `Flex` root with the `title` drawn before the slot. `CardHeader` has no close button and no shared state.
  - Tier and composition: a molecule of `Flex` and a `strong`, one of the text elements a molecule may render.
  - Classes: `card-header` on the root `Flex` (`align="center" gap="small"`), `card-header-title` on the `strong`, drawn only when `title` is set. Styles, the padding inside `:where()` so a card's own class wins:

    ```css
    :where(.card-header) {
      padding: var(--space-4) 18px var(--space-3);
    }

    .card-header-title {
      font-size: var(--fs-ui);
      font-weight: 600;
    }

    @media (max-width: 760px) {
      :where(.card-header) {
        padding: 14px 14px var(--space-3);
      }
    }
    ```

    The values are `SettingsCard`'s today (`.settings-card-body` padding `16px 18px`, `14px` on a phone, and a `default` gap of 12px between its title and its content), so the plainest card needs no class of its own.
  - Events and docs: no emits. A component JSDoc block that says the root is a `Flex` lined up on the center with a small gap, that `align`, `direction` and `gap` given to `CardHeader` reach that `Flex`, and that a card's own class sets another padding.
  - Tests: `web/tests/Card.test.js`.
- Create: `web/src/components/containers/CardBody.vue`: the body of a card.
  - Props: `...makeTagProps()`, passed to the `Block`.
  - Reuse: `ModalBody.vue` is the part it mirrors: a `Block` root with its padding inside `:where()`. Its top padding applies only as the card's first child, as `ModalBody.vue` pads only `:where(.modal-body:last-child)`, so a body under a header starts at the header's 12px bottom padding. A sibling selector naming `.card-header` fails `local/class-name-prefix` and `local/no-shared-class`, since the class is `CardHeader`'s.
  - Tier and composition: a molecule of `Block`.
  - Classes: `card-body` on the `Block`. Styles:

    ```css
    :where(.card-body) {
      padding: 0 18px var(--space-4);
    }

    :where(.card-body:first-child) {
      padding-top: var(--space-4);
    }

    @media (max-width: 760px) {
      :where(.card-body) {
        padding: 0 14px 14px;
      }

      :where(.card-body:first-child) {
        padding-top: 14px;
      }
    }
    ```

    The first-child rule is written again inside the media query because both selectors have zero specificity, so the later one wins. A `v-if` header that renders nothing leaves a comment node, which `:first-child` does not count, so a `SettingsCard` with no title keeps 16px above its body.
  - Events and docs: no emits. A component JSDoc block that says a body that is the card's first child has top padding and a body after a `CardHeader` starts under it with no space added, and that a card's own class sets another padding. A JSDoc line on `tag` comes from the factory.
  - Tests: `web/tests/Card.test.js`.
- Create: `web/src/components/containers/CardFooter.vue`: the action row of a card.
  - Props: none. The root `Flex` is `justify="end"`, as `ModalFooter.vue` defaults; a card passes `justify`, `direction` or `gap` to it as fallthrough attributes, as with `CardHeader`.
  - Reuse: `ModalFooter.vue`, a `Flex` root with its own padding.
  - Tier and composition: a molecule of `Flex`.
  - Classes: `card-footer`. Styles:

    ```css
    :where(.card-footer) {
      padding: 0 18px var(--space-4);
    }

    @media (max-width: 760px) {
      :where(.card-footer) {
        padding: 0 14px 14px;
      }
    }
    ```

  - Events and docs: no emits. A component JSDoc block that names the `Flex` options a card may pass.
  - Tests: `web/tests/Card.test.js`.
- Modify: `web/src/components/settings/SettingsCard.vue`: the template becomes a `Card` with its `title`, which draws the `CardHeader`, and a `CardBody` for the slot, which passes on the `titleId` that `Card` gives it. The `.settings-card-body` and `.settings-card-title` styles go, and with them the whole style block and the component's own `useId`.
  - Reuse: `Card`, `CardHeader`, `CardBody`.
  - Tier and composition: a molecule of `Card`, its parts and a column `Flex` (`gap="default"`, the gap it has today), which keeps the slot's content a flex item: `ButtonGroup.vue` is `display: inline-flex`, and in a plain `Block` the Theme buttons would shrink to their content.
  - Classes: none left. `data-component="SettingsCard"` stays on the `Card`.
  - Tests: `web/tests/SettingsModal.test.js` lines 62 and 203 read `.card-header-title`; the case "names the theme buttons by the Theme title" (line 128) finds the labelled element with class `card-header` and text `Theme`.
- Modify: `web/src/components/planning/PlanningGroupHeader.vue`: the root `Flex` (`align="start" gap="small" class="planning-group-header"`) becomes `CardHeader align="start" class="planning-group-header"`. The `.planning-group-header` padding `12px 12px 6px 8px` stays and overrides `CardHeader`'s.
  - Props: unchanged. DEV-0166 moves its hand-written `tag` and `label` onto factories; this work leaves them as they are.
  - Reuse: `CardHeader`; the inner `Flex` elements stay.
- Modify: `web/src/components/planning/SprintGroup.vue`: the `Sheet` (`tag="article" border rounded="default"`) becomes `Card tag="article"`, with the same `class`, `data-group` and `aria-labelledby`. The body `Flex` (`direction="column" gap="default" class="sprint-group-body"`) becomes a `CardBody class="sprint-group-body"` holding a `Flex direction="column" gap="default"` with the same children. The `Sheet` import goes.
- Modify: `web/src/components/planning/BacklogGroup.vue`: the `Sheet` becomes `Card tag="article"` with the same `class`, `data-group` and `aria-labelledby`. The `Sheet` import goes.
- Modify: `web/src/components/planning/PlanningMainWindow.vue`, the loading `List` near line 72 (`planning-main-window-skeleton`): the `Sheet border rounded="default"` becomes `Card class="planning-main-window-skeleton"`. The `Sheet` import stays for the `code` element of the empty state (`planning-main-window-command`).
- Modify: `web/src/components/epics/EpicsCard.vue`: the `Sheet ref="card"` becomes a `Card ref="card"` with `:tag="props.sheet ? 'div' : 'aside'"`, `:border="!props.sheet"`, `:rounded="props.sheet ? 'none' : 'default'"` and the same `aria-label`, `aria-busy` and `class`. The `Block class="epics-card-scroll"` becomes `CardBody class="epics-card-scroll"`. `useComponentElement(card)` reads `$el`, which is the sheet's element through `Card`. The `Sheet` import goes; `Block` stays for the list wrapper.
- Modify: `web/src/components/epics/EpicsHeader.vue`: the root `Flex` (`align="center" gap="small" class="epics-header"`) becomes `CardHeader class="epics-header"`, whose defaults are that alignment and gap. The `.epics-header` padding stays. The `Flex` import goes.
- Modify: `web/src/components/board/KanbanColumn.vue`: the `Sheet` becomes a `Card` with the same `id`, `tag="section"`, `bg-color="surface-2"`, `aria-label`, data attributes and `class`. The head `Flex` becomes `CardHeader :direction="collapsed ? 'column' : 'row'" :gap="collapsed ? 'default' : 'small'"` with the same `class`. The foot `Flex` becomes `CardFooter direction="column" gap="x-small" class="kanban-column-foot"` with the same `v-if` and `v-show`; its `justify-content: flex-end` changes nothing, since the column is as tall as its buttons. The `List` stays the lane's body: it is the element that scrolls, the one `useLaneSortable` binds, and the `[data-column]` element that `useCardMoveKeys.js` (`card.closest('[data-column]')`) and `useTicketContextMenu.js` look up, so a `CardBody` around it would move the scroller to a new element. The `Sheet` and `Flex` imports go.
- Modify: `web/src/components/tickets/TicketsMainWindow.vue`: the error and empty `Sheet border rounded="default"` become `Card`. The `Sheet` import stays for the `code` element (`tickets-main-window-command`).
- Modify: `web/src/components/display/DataTable.vue`: the root `Sheet ref="sheet" border rounded="default"` becomes `Card ref="card"`, with the same `class` and `v-bind="rootAttrs"`; `const sheet = useTemplateRef('sheet')` becomes `const card = useTemplateRef('card')`, and `useComponentElement(sheet)` becomes `useComponentElement(card)`. The `Sheet` import goes.
- Test: `web/tests/makeTagProps.test.js`, `web/tests/makeLayoutProps.test.js`, `web/tests/Card.test.js`, `web/tests/SettingsModal.test.js`. The other suites that render these cards (`EpicsCard`, `EpicsSheet`, `KanbanColumn`, `PlanningMainWindow`, `PlanningPage`, `DataTable`, `TicketsMainWindow`) select by the classes and data attributes that stay, and must pass unchanged.

Layers for the whole ticket: web only. The server (`internal/`), the API, the CLI and the MCP tools serve the same data; nothing here reads or writes it.

**Confidence notes.** The fallthrough of `align` to a root component and the scoped `:where()` rewrite were run on the pinned versions on 2026-11-26. The look of each card is proven only in a browser, since happy-dom lays nothing out; the User Testing Guide is that proof.

**Amended 2026-11-26, during the build:** `CardBody`'s top padding moved from a `.card-header + .card-body` sibling rule to a `:first-child` rule, because the sibling rule names `CardHeader`'s class and fails `local/class-name-prefix` and `local/no-shared-class`. The padding each card renders is the same.

## Phase 1: the factory and the Card family

The factory and the four components, with their unit tests. Nothing uses the components yet, so the board is unchanged and the phase is proven by its tests and lint.

### Task 1: makeTagProps

**Kind:** core (every component that spreads a factory reads its shape)
**Breaking cases:** a caller that replaces `tag` on the object it got must leave the next call's `tag` intact (reused state, targets a factory that returns its shared object); `makeLayoutProps().tag` must be the object `makeTagProps()` returns (targets a second copy of `tag` left in `makeLayoutProps`).

**Files:**

- Create: `web/src/props/makeTagProps.js`
- Modify: `web/src/props/makeLayoutProps.js`
- Modify: `CLAUDE.md`
- Test: `web/tests/makeTagProps.test.js`, `web/tests/makeLayoutProps.test.js`

**Interfaces:**

- Produces: `makeTagProps(): { tag: { type: StringConstructor, default: 'div' } }`
- Produces: `makeLayoutProps(): { tag: …, gap: { type: String, default: 'default' } }`, with `tag` from `makeTagProps()`

- [x] **Step 1: Write the tests.** In `web/tests/makeTagProps.test.js`: "declares tag", asserting `Object.keys(makeTagProps())` equals `['tag']`, `tag.type` is `String` and `tag.default` is `'div'`; "returns a fresh object each call", which sets `makeTagProps().tag = null` and asserts `makeTagProps().tag.default` is `'div'`. In `web/tests/makeLayoutProps.test.js`: "takes tag from makeTagProps", asserting `expect(makeLayoutProps().tag).toBe(makeTagProps().tag)`.
- [x] **Step 2: Run them, watch them fail.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/makeTagProps.test.js tests/makeLayoutProps.test.js
  ```

  With `makeTagProps.js` written first, in the shape of `makeLayoutProps.js` (a module constant, a JSDoc block, an arrow that returns a spread copy), expect "takes tag from makeTagProps" to fail on `toBe`, since `makeLayoutProps` still has its own `tag`; a missing-module error does not count. Show "returns a fresh object each call" can fail by making `makeTagProps` return `tagProps` itself, running it, and restoring the spread.
- [x] **Step 3: Implement.** `makeLayoutProps.js` drops its own `tag` and returns `{ ...makeTagProps(), ...layoutProps }`. Edit CLAUDE.md check 1: the factory list gains `makeTagProps` (`tag`) and reads `makeLayoutProps` (`tag` through `makeTagProps`, `gap`), and the sentence on factories with no argument names `makeTagProps`, `makeLayoutProps` and `makeControlProps`.
- [x] **Step 4: Run them, watch them pass.** The same command, then `npm run lint:js` for `local/props-shape`.
- [x] **Step 5: Commit.** `feat(web): add makeTagProps and spread it in makeLayoutProps`

### Task 2: Card, CardHeader, CardBody and CardFooter

**Kind:** peripheral (markup and styles), with unit tests because the ticket asks for them
**Breaking cases:** `Card` given `:border="false"` and `rounded="none"` must render no `sheet-border` and no `sheet-rounded-*` class (targets a default of `true` or `'default'` that a falsy value fails to replace); `CardHeader` given `align="start"` must render `flex-align-start` and no `flex-align-center` (targets the part's own value winning over the card's).

**Files:**

- Create: `web/src/components/containers/Card.vue`
- Create: `web/src/components/containers/CardHeader.vue`
- Create: `web/src/components/containers/CardBody.vue`
- Create: `web/src/components/containers/CardFooter.vue`
- Test: `web/tests/Card.test.js`

**Interfaces:**

- Consumes: `makeTagProps(): { tag: { type: String, default: 'div' } }`
- Consumes: `Sheet` props `tag`, `bgColor`, `border` (`boolean | 't' | 'b' | 's' | 'e'`), `rounded`; it renders the classes `sheet-bg-color-<bgColor>`, `sheet-border` for `true`, `sheet-border-<top|bottom|start|end>` for a side, and `sheet-rounded-<rounded>` unless `none`.
- Consumes: `Flex` props `align`, `direction`, `justify`, `gap`; it renders `flex-align-<align>`, `flex-<direction>`, `flex-justify-<justify>`, `flex-gap-<gap>`.
- Produces: `Card` props `tag` (`'div'`), `bgColor` (`'surface'`), `border` (`true`), `rounded` (`'default'`); default slot.
- Produces: `CardHeader` prop `title` (`''`); default slot after the title.
- Produces: `CardBody` prop `tag` (`'div'`); default slot.
- Produces: `CardFooter`, no props; default slot.

- [x] **Step 1: Write the tests** in `web/tests/Card.test.js`, mounting with `createApp` and `h` into a happy-dom host as `web/tests/Modal.test.js` does:
  - "draws a bordered sheet with the card radius": a bare `Card` renders a `div` whose classes include `sheet`, `sheet-bg-color-surface`, `sheet-border` and `sheet-rounded-default`.
  - "passes its surface props to the sheet": `{ tag: 'aside', bgColor: 'surface-2', border: false, rounded: 'none' }` renders an `aside` with `sheet-bg-color-surface-2`, no `sheet-border` and no class starting `sheet-rounded-`; `{ border: 'b' }` renders `sheet-border-bottom`.
  - "gives its attributes to the sheet's element": `aria-label`, `data-group` and `class` reach the `div`.
  - "draws the title before the slot": `CardHeader` with `title: 'Theme'` and a slot `span` renders `.card-header > strong.card-header-title` with text `Theme` as the first child and the `span` after it; without `title`, no `.card-header-title`.
  - "lines its header up on the center with a small gap, unless the card says otherwise": a bare `CardHeader` has `flex-align-center`, `flex-row` and `flex-gap-small`; `{ align: 'start', direction: 'column', gap: 'default' }` gives `flex-align-start`, `flex-column`, `flex-gap-default` and none of the three defaults.
  - "renders the body in the element it is given": `CardBody` with `tag: 'form'` renders `form.card-body` holding the slot.
  - "ends the footer's items at the end": a bare `CardFooter` has `card-footer` and `flex-justify-end`; `{ direction: 'column', gap: 'x-small' }` gives `flex-column` and `flex-gap-x-small`.
- [x] **Step 2: Run them.**

  ```
  npx vitest run tests/Card.test.js
  ```

  Show the breaking cases can fail: with the components written, give `Card`'s `Sheet` a literal `border` in place of `:border="props.border"`, and add `defineOptions({ inheritAttrs: false })` to `CardHeader`; run, see "passes its surface props to the sheet" and the `CardHeader` alignment case fail, and restore both files.
- [x] **Step 3: Implement** the four components as the Code grounding gives them: `Card` in the shape of `Modal.vue`'s `Sheet` with its props bound, `CardHeader` in the shape of `ModalHeader.vue`, `CardBody` in the shape of `ModalBody.vue`, `CardFooter` in the shape of `ModalFooter.vue`, each with the styles listed there.
- [x] **Step 4: Run them, watch them pass,** then lint the new files:

  ```
  npx vitest run tests/Card.test.js
  npm run lint
  ```

- [x] **Step 5: Commit.** `feat(web): add the Card, CardHeader, CardBody and CardFooter containers`

### Testing

- [x] **Unit** · `web/tests/makeTagProps.test.js`: declares `tag`, fresh object each call. `web/tests/makeLayoutProps.test.js`: `tag` is `makeTagProps().tag`. `web/tests/Card.test.js`: the seven cases in Task 2.
- [x] **Feature** · N/A: no page uses the components until Phase 2.
- [x] **Verification** · Done when: the four components exist in `web/src/components/containers/` with JSDoc on their props and unit tests in `web/tests/`; `makeTagProps.js` declares `tag`, `makeLayoutProps` spreads it and CLAUDE.md check 1 names it. Run in `web/`:

  ```
  npm test
  npm run lint
  npm run lint:rules
  ```

  Each exits 0.

  *Verified 2026-11-26 at 9a00ba0: `npm test` 201 files, 2081 tests passed; `npm run lint` exit 0; `npm run lint:rules` 247 passed, 0 failed.*

##### Manual

N/A: nothing on the board changes in this phase.

## Phase 2: build the cards from the family

Every bordered card on the board moves onto `Card` and its parts. Each task is one surface and is proven by the suite, the search below and the User Testing Guide in a browser.

### Task 3: the Settings cards

**Kind:** peripheral (markup)
**Breaking cases:** the Theme card's three buttons must still share the card's width at 390 px (targets the inline-flex `ButtonGroup` shrinking outside a flex column); the This board card, with no title, must keep 16px above its list (targets the first-child rule missing a body whose `v-if` header rendered nothing).

**Files:**

- Modify: `web/src/components/settings/SettingsCard.vue`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `Card` (`tag`, `bgColor`, `border`, `rounded`), `CardHeader` (`title`), `CardBody` (`tag`).
- Produces: `SettingsCard` keeps its `title` prop and its default slot with `{ titleId }`, the title's id, or `undefined` with no title.

- [x] **Step 1: Implement.** The template becomes:

  ```
  Card (data-component="SettingsCard")
    CardHeader (v-if="props.title", :id="titleId", :title="props.title")
    CardBody
      Flex (direction="column", gap="default")
        slot (:title-id="props.title ? titleId : undefined")
  ```

  The `id` goes on the header, whose only text is the title, so `aria-labelledby="<titleId>"` on the Theme `ButtonGroup` still names it "Theme". Remove the style block. Update the component's JSDoc to say the card is a `Card` with a `CardHeader` for the title.
- [x] **Step 2: Update the tests** in `web/tests/SettingsModal.test.js`: `.settings-card-title` becomes `.card-header-title` (lines 62 and 203), and the Theme case expects the labelled element to have class `card-header` and text `Theme`.
- [x] **Step 3: Run them.**

  ```
  npx vitest run tests/SettingsModal.test.js
  ```

- [x] **Step 4: Commit.** `refactor(web): build the Settings cards from Card`

Covered by: User Testing Guide steps 16 to 18.

### Task 4: the Planning groups and the loading skeleton

**Kind:** peripheral (markup)
**Breaking cases:** a sprint's goal, progress bar and phone Start button must keep their 12px gaps and the `4px 16px 14px 44px` padding, `16px` on the left at 390 px (targets the column `Flex` lost inside `CardBody`, or `CardBody`'s padding winning); the active sprint's border must keep its accent mix (targets the `sprint-group-active` class lost on `Card`).

**Files:**

- Modify: `web/src/components/planning/PlanningGroupHeader.vue`
- Modify: `web/src/components/planning/SprintGroup.vue`
- Modify: `web/src/components/planning/BacklogGroup.vue`
- Modify: `web/src/components/planning/PlanningMainWindow.vue`

**Interfaces:**

- Consumes: `Card` (`tag`, `bgColor`, `border`, `rounded`), `CardHeader` (`title`; `align`, `direction`, `gap` reach its `Flex`), `CardBody` (`tag`).

- [x] **Step 1: Implement.** `PlanningGroupHeader`'s root becomes `CardHeader align="start" class="planning-group-header"`, its children unchanged. `SprintGroup` and `BacklogGroup` change their `Sheet` to `Card tag="article"`, keeping every other attribute. `SprintGroup`'s body becomes:

  ```
  CardBody.sprint-group-body
    Flex (direction="column", gap="default")
      p.sprint-group-goal (v-if="sprint.goal")
      SprintProgress
      Flex (v-if="hasAction && isPhone", gap="none")
  ```

  `PlanningMainWindow`'s skeleton `Sheet border rounded="default" class="planning-main-window-skeleton"` becomes `Card class="planning-main-window-skeleton"`. Remove the imports the change leaves unused.
- [x] **Step 2: Run the Planning suites.**

  ```
  npx vitest run tests/PlanningMainWindow.test.js tests/PlanningPage.test.js tests/PlanningRows.test.js tests/PlanningRow.test.js
  ```

- [x] **Step 3: Commit.** `refactor(web): build the Planning groups from Card`

Covered by: User Testing Guide steps 6 to 10.

### Task 5: the Epics card

**Kind:** peripheral (markup)
**Breaking cases:** in the phone sheet the card must draw no border and no radius (targets `Card`'s `true` and `'default'` defaults kept over `false` and `'none'`); the list must still scroll on its own under the header with its `8px` padding and top border (targets `CardBody`'s padding or the header rule winning over `.epics-card-scroll`).

**Files:**

- Modify: `web/src/components/epics/EpicsCard.vue`
- Modify: `web/src/components/epics/EpicsHeader.vue`

**Interfaces:**

- Consumes: `Card` (`tag`, `bgColor`, `border`, `rounded`), `CardHeader` (default `align="center" gap="small"`), `CardBody` (`tag`).

- [x] **Step 1: Implement.** In `EpicsCard`, the `Sheet` becomes `Card` with the same `ref`, `tag`, `border`, `rounded`, `aria-label`, `aria-busy` and `class`; the `Block class="epics-card-scroll"` becomes `CardBody class="epics-card-scroll"`. In `EpicsHeader`, the root `Flex` becomes `CardHeader class="epics-header"`. Remove the imports the change leaves unused.
- [x] **Step 2: Run the Epics suites.**

  ```
  npx vitest run tests/EpicsCard.test.js tests/EpicsSheet.test.js tests/SearchHeader.test.js
  ```

- [x] **Step 3: Commit.** `refactor(web): build the Epics card from Card`

Covered by: User Testing Guide steps 11 to 13.

### Task 6: the board's lanes

**Kind:** peripheral (markup)
**Breaking cases:** a folded lane must keep its 46px rail with the dot, the vertical title, the count and the toggle stacked 12px apart, and its dot at the expanded lane's height (targets the `direction` and `gap` of `CardHeader` left at the defaults); the Done lane's Show all and New ticket buttons must stay full width and 4px apart (targets the footer's `direction` and `gap`).

**Files:**

- Modify: `web/src/components/board/KanbanColumn.vue`

**Interfaces:**

- Consumes: `Card` (`tag`, `bgColor`, `border`, `rounded`), `CardHeader` (`align`, `direction`, `gap` reach its `Flex`), `CardFooter` (`justify`, `direction`, `gap` reach its `Flex`).

- [x] **Step 1: Implement.** The lane becomes:

  ```
  Card (:id, tag="section", bg-color="surface-2", :aria-label, data-kanban-column, :data-collapsed, :class)
    CardHeader (:direction="collapsed ? 'column' : 'row'", :gap="collapsed ? 'default' : 'small'", :class)
      StatusDot, h4.kanban-column-title, Block.kanban-column-count, Button.kanban-column-toggle
    List.kanban-column-body (unchanged)
    CardFooter (v-if, v-show, direction="column", gap="x-small", class="kanban-column-foot")
      Button.kanban-column-show-toggle, Button.kanban-column-new-ticket
  ```

  Remove the imports the change leaves unused.
- [x] **Step 2: Run the board suites.**

  ```
  npx vitest run tests/KanbanColumn.test.js tests/KanbanCard.test.js tests/useCardMoveKeys.test.js tests/TicketContextMenu.test.js
  ```

- [x] **Step 3: Commit.** `refactor(web): build the board's lanes from Card`

Covered by: User Testing Guide steps 2 to 5.

### Task 7: the Tickets page and the data table

**Kind:** peripheral (markup)
**Breaking cases:** the data table must keep focus on a row after a sort and after the drawer closes (targets the `card` ref no longer resolving to the table's root element in `useDataTable`).

**Files:**

- Modify: `web/src/components/tickets/TicketsMainWindow.vue`
- Modify: `web/src/components/display/DataTable.vue`

**Interfaces:**

- Consumes: `Card` (`tag`, `bgColor`, `border`, `rounded`); `useComponentElement(component: Ref<ComponentPublicInstance | null>): ComputedRef<Element | undefined>`, which returns `component.value?.$el`.

- [x] **Step 1: Implement.** In `TicketsMainWindow`, the error and empty `Sheet border rounded="default"` become `Card`. In `DataTable`, the root `Sheet` becomes `Card ref="card"` with the same `class` and `v-bind="rootAttrs"`, `useTemplateRef('sheet')` becomes `useTemplateRef('card')` under the name `card`, and `useComponentElement(card)` replaces `useComponentElement(sheet)`. Remove the imports the change leaves unused.
- [x] **Step 2: Run the suites.**

  ```
  npx vitest run tests/TicketsMainWindow.test.js tests/DataTable.test.js tests/useDataTable.test.js
  ```

- [x] **Step 3: Commit.** `refactor(web): build the Tickets page's cards from Card`

Covered by: User Testing Guide steps 19 to 22.

### Testing

- [x] **Unit** · the whole suite in `web/`, with `web/tests/SettingsModal.test.js` reading the new title class and every other suite unchanged.
- [x] **Feature** · N/A: the web board has no feature tests beyond the component suites; the browser check is the User Testing Guide.
- [x] **Verification** · Done when: the cards are built from the family, and the search finds no card sheet outside `Card.vue`; `make web-lint` and `npm test` pass. Run from the repository root:

  ```
  grep -rn 'rounded="default"' web/src/components
  grep -rn "<Sheet" web/src/components/settings web/src/components/planning web/src/components/epics web/src/components/board/KanbanColumn.vue web/src/components/tickets web/src/components/display/DataTable.vue
  make web-lint
  cd web
  npm test
  ```

  Expect the first search to print nothing, the second to print only the two `code` sheets (`planning-main-window-command` in `PlanningMainWindow.vue` and `tickets-main-window-command` in `TicketsMainWindow.vue`), and both checks to exit 0.

  *Verified 2026-11-26 at 7b4f252: the first search printed nothing; the second printed only `TicketsMainWindow.vue:70` and `PlanningMainWindow.vue:100`, the two `code` sheets; `make web-lint` exit 0 (`lint:rules` 247 passed, 0 failed); `npm test` 201 files, 2081 tests passed.*

##### Manual

N/A: the cards are meant to look the same, and happy-dom lays nothing out, so the proof is the user's side-by-side comparison in the User Testing Guide, which a subagent runs once before the hand-off to check its steps work.

## Review fixes

The whole-ticket review (Opus, 2026-11-26) found 0 Critical, 1 Important and 8 Minor issues. Fixed on this branch:

- [x] I1: `Card` takes `title` and draws the `CardHeader`; `SettingsCard` passes its title to `Card`. Tests in `web/tests/Card.test.js`: "draws its title in a header the slot can name" and "draws no header without a title".
- [x] M1: the parts write 12px as `var(--space-3)` and 16px as `var(--space-4)`. The scale has no 18px or 14px step, so those stay in pixels.
- [x] M6: `CardBody`'s phone first-child rule has a comment with its reason, and its JSDoc covers a body after any element.
- [x] M7: "takes tag from makeTagProps" mocks `makeTagProps` with a sentinel, so it survives a factory that copies each prop.
- [x] M8: `web/tests/SettingsModal.test.js` asserts the untitled card's body is its card's first child, and the reports record failure runs for "declares tag" and the Theme labelling case.

Moved to DEV-0166, which settles the factories' argument form: M2 (`CardHeader` and `CardFooter` pass `align`, `direction`, `gap` and `justify` to `Flex` untyped) and M3 (`Card` restates `Sheet`'s `bgColor`, `border` and `rounded`). M4 and M5 were already DEV-0166's.

*Fixed in 759087c and verified 2026-11-26: `npm test` 201 files, 2084 tests passed; `npm run lint` exit 0; `lint:rules` 247 passed, 0 failed; the `rounded="default"` search printed nothing.*

## User Testing Guide

*Rehearsed 2026-11-26: driven once without a browser, since no Chrome was connected: Setup run, both servers started, every URL and API route loaded over HTTP, and every control, label and shortcut the steps quote found in the source; 4 steps corrected and re-driven (Setup 3 and 4 and Walkthrough 21 moved off ports 7700 and 7701, which your own servers hold; Walkthrough 7 names the closed sprints, since the repository has no planned one).*
*Needs you: Setup steps 3 and 4 (two servers in two terminals), and every Walkthrough step: the cards are meant to look the same, so you compare them by eye.*

Each step compares the branch's board on port 17700 (after) with the board built from `origin/main` on port 17701 (before). Open both in two windows of the same width. To switch the width, open DevTools, turn on the device toolbar (Ctrl+Shift+M) and set the width to 1440 or 390. To switch the theme, open Settings (the gear in the sidebar) and pick Light or Dark under Theme, in both windows.

### Setup

1. Built the before binary already, from `7df8193`, the commit the branch starts from, into the scratchpad. To build it again:

   ```
   B=/tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/before
   rm -rf $B
   mkdir -p $B
   cd /storage/development/lioneil/diskette
   git archive 7df8193 | tar -x -C $B
   cd $B
   make build
   ```

2. Built the branch's binary already. To build it again:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

3. In one terminal, serve the branch's board for this repository:

   ```
   cd /storage/development/lioneil/diskette
   ./diskette serve --port 17700
   ```

4. In a second terminal, serve the before board for the same repository:

   ```
   cd /storage/development/lioneil/diskette
   /tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/before/diskette serve --port 17701
   ```

5. Made an empty project already, for the Tickets page's empty state. To make it again:

   ```
   E=/tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/empty
   rm -rf $E
   mkdir -p $E
   cd $E
   git init -q
   /storage/development/lioneil/diskette/diskette init --key EM --name Empty
   ```

### Walkthrough

1. At 1440 px in the Light theme, open http://127.0.0.1:17700/board and http://127.0.0.1:17701/board.
2. Expect each lane's border, radius, gray fill, header row (dot, name, count, fold button) and card list to match.
3. Press the fold button of the To do lane in both windows. Expect the same 46px rail, with the dot, the vertical name, the count and the button stacked at the same heights. Press it again to unfold.
4. Scroll to the Done lane. Expect the Show all button (when the lane hides tickets) and the New ticket button at the same width, padding and 4px apart.
5. Hover a lane's New ticket button and Tab to it. Expect the same hover fill and focus ring.
6. Open http://127.0.0.1:17700/planning and http://127.0.0.1:17701/planning. Expect the active sprint's card, with its accent border, name, badges, dates, tally, goal, progress bar and actions, to match.
7. Expect the closed sprints and the Backlog to match, including the Backlog's tally and its New ticket icon button (the plus).
8. Collapse a sprint with its chevron in both windows. Expect the same header and body with the rows hidden.
9. In DevTools, open the Network panel, set throttling to its slowest preset (3G), and reload both Planning pages. Expect the three loading cards to have the same border, radius and 16px padding. Set throttling back to No throttling.
10. Switch both windows to 390 px. Expect the sprint cards' body to start 16px from the left edge, and the active sprint's Start or Complete button under the progress bar, at the full width.
11. At 1440 px, expect the Epics card on the right of the Planning page to match: its header (title, count, search button, New epic), the top border over the list, and the list's padding.
12. Press Shift+F in both windows to open the epics search. Expect the same field over the header. Press Escape.
13. At 390 px, press the Epics button in the Planning header in both windows. Expect the sheet to show the card with no border and no radius of its own, and the list to scroll under the header.
14. Switch both windows to the Dark theme and repeat steps 2, 6 and 11 at 1440 px and at 390 px. Expect the borders, fills and text colors to match.
15. Switch back to the Light theme at 1440 px.
16. Open Settings in both windows. Expect the Theme, Epics and Sprints cards (title, then the control 12px under it, inside 16px by 18px of padding) and the This board card (no title, 16px above the list) to match.
17. At 390 px, open Settings in both windows. Expect the same cards with 14px of padding, and the Theme card's three buttons sharing the card's whole width.
18. Tab through the Theme buttons. Expect the same focus ring. Close Settings with Escape.
19. At 1440 px, open http://127.0.0.1:17700/tickets and http://127.0.0.1:17701/tickets. Expect the table's border, radius, header row, rows and footer to match. Sort by a column, open a ticket with Enter, close the drawer with Escape, and expect focus back on that row in both windows.
20. In DevTools, open the Network panel's request blocking (More tools, Network request blocking), add the pattern `*/api/v1/tickets*`, and reload both Tickets pages. Expect the same error card with Cannot load the tickets. and a Retry button. Remove the pattern.
21. Stop both servers with Ctrl+C, then serve the empty project with each binary:

    ```
    cd /tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/empty
    /storage/development/lioneil/diskette/diskette serve --port 17700
    ```

    and in the second terminal:

    ```
    cd /tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/empty
    /tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/before/diskette serve --port 17701
    ```

22. Open http://127.0.0.1:17700/tickets and http://127.0.0.1:17701/tickets. Expect the same empty card with No tickets yet., the art and the New ticket button, at 1440 px and at 390 px, in both themes.

### Cleanup

1. Stop both servers with Ctrl+C.
2. Remove the before build and the empty project:

   ```
   rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/before
   rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/b1bb70c6-8bff-4a34-946b-650c42f0f8db/scratchpad/empty
   ```
