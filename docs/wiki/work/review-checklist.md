# Review checklist

Every code review brief, the whole-ticket review and each task review alike, includes this page verbatim, as every implementation brief includes the Lessons for agent briefs in `CLAUDE.md`. The reviewer reads [Principles](../coding/vue/principles.md) first, checks the diff against each item, and reports each breach as a finding with its `file:line` and the guide page it breaks. A breach the spec or the plan decided is still a finding, reported against that document: an approved plan never makes a breach a strength. Lint already checks the rules the guides mark with a lint rule; these are the rules the guides leave to review.

## Components

- **Componentize** ([principles](../coding/vue/principles.md)): markup with its own state, behavior or ARIA is its own component, even with one caller. A control the diff adds inside a larger template, such as a trigger with its menu, a chip, or a button with its own handlers and keys, is extracted into its own component.
- **Single responsibility** ([principles](../coding/vue/principles.md), SOLID): a component renders one thing and a composable handles one concern. A component the diff grows by a second control, menu or section is a finding unless that part is its own component.
- **Placement** ([principles](../coding/vue/principles.md)): code goes in the layer responsible for it, even with one caller. YAGNI limits features and options; it never decides which file code goes in.
- **State** ([principles](../coding/vue/principles.md)): the state a component renders comes from its own composable, named after it. No parent holds it and passes it down.
- **Events** ([components](../coding/vue/components.md)): a component emits only what its own markup triggers. Opening another component calls that component's composable.
- **Props** ([components](../coding/vue/components.md)): names follow Vuetify; `color` and `variant` come from the shared set; a family's props come from its factory, and no shared key is written again after the spread.
- **Parts and slots** ([components](../coding/vue/components.md)): a text part is a prop and a markup part is a family component; a group takes its members through slots.
- **ARIA** ([components](../coding/vue/components.md)): `aria-*` attributes pass through to the element that needs them, split with `useSplitAttrs` when the root is a different element.
- **Folder and tier** ([structure](../coding/vue/structure.md)): the folder is a shared kind or one feature; the tier is read from the component's material; a molecule with a surface composes `Sheet`.
- **Shape** ([components](../coding/vue/components.md)): a new or changed component has a shape approved with the mockup. A visible change the mockup does not show is a regression.

## Composables

- **Name** ([composables](../coding/vue/composables.md)): named after what it manages; a component's own composable takes the component's name.
- **Shared state** ([composables](../coding/vue/composables.md)): state every caller shares is at module scope, and state each caller gets its own copy of is inside the function. Each piece of derived state comes from one composable.
- **Watchers** ([composables](../coding/vue/composables.md)): a watcher on shared state is created once, in a module-scope `effectScope(true)`.
- **Inputs** ([composables](../coding/vue/composables.md)): a ref or getter input is read with `toValue()`.
- **Cleanup** ([composables](../coding/vue/composables.md)): every listener, timer and subscription is removed in `onScopeDispose`.
- **No `emit`** ([composables](../coding/vue/composables.md)): a composable takes a callback and never receives `emit`.
- **Pure logic** ([composables](../coding/vue/composables.md)): a pure helper one composable uses is a private function above it in the same file; logic several composables use becomes a composable.
- **Interface** ([principles](../coding/vue/principles.md), SOLID): a composable returns only what its callers use, and a component takes only the props it renders.

## Styling, icons and the API

- **Scoped styles and layout** ([styling](../coding/vue/styling.md)): styles are scoped; layout comes from `Flex` and `Grid` props; a component with nothing of its own to style has no class and no style.
- **Class names** ([styling](../coding/vue/styling.md)): whole words, never `btn`, `sm` or `desc`.
- **Tokens** ([styling](../coding/vue/styling.md)): colors, spacing, radii and shadows come from custom properties, including the `rgb()` and `hsl()` functions Stylelint lets through.
- **Soft variant** ([styling](../coding/vue/styling.md)): content in a colored container takes its `color` with `variant="soft"`.
- **Global CSS** ([styling](../coding/vue/styling.md)): only in `styles/`, each rule with a comment saying why it is global.
- **Icons** ([icons](../coding/vue/icons.md)): copied verbatim from Lucide, or Tabler as the fallback, with the source URL in a comment; data that picks an icon holds the component; the control around an icon has the accessible name.
- **API** ([api](../coding/vue/api.md)): only `api/client.js` calls `fetch`; one module per REST resource; only composables import `api/`.
- **Pages** ([routing](../coding/vue/routing.md)): a page reads the route and renders feature components; `App.vue` holds the layout, the router view and the global overlays.

## JavaScript

- **Comments** ([comments](../coding/javascript/comments.md)): a comment gives the reason for the code, in full sentences.
- **Names** ([naming](../coding/javascript/naming.md)): module constants are UPPER_SNAKE, booleans start with `is`, `has` or `can`, and a one or two letter name is used for a few lines at most.
- **Expressions** ([expressions](../coding/javascript/expressions.md), [async](../coding/javascript/async.md)): `?.` and `??` for missing values; `async` and `await` over `.then` chains.
- **Functions and modules** ([functions](../coding/javascript/functions.md), [modules](../coding/javascript/modules.md)): a function is defined above the first line that calls it while the module loads; a function in an object literal is an arrow; exports are named, except the four kinds the guide lists.
- **JSDoc** ([JavaScript JSDoc](../coding/javascript/jsdoc.md), [Vue JSDoc](../coding/vue/jsdoc.md)): a private helper has a one-sentence description; `ref(null)` and `ref([])` have a `@type`; a ref whose value shows its type has none.

## This project

- Every Code grounding check in `CLAUDE.md` holds for every file in the diff, whatever the plan wrote under it.
- Every lesson in Lessons for agent briefs in `CLAUDE.md` holds.
- Every test the diff adds meets Testing effort in `CLAUDE.md`: a bug that regressed and was met twice, tricky UI, logic critical to the business, or a negative path whose handling matters. A test outside those cases is a finding.
- No ticket codes or process words in source, tests or commit messages; no em or en dashes; US spelling.
