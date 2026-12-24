# Vue Style Guide Overrides

This guide keeps every rule of the [Vue style guide](https://vuejs.org/style-guide/) except the ones below. Each row names the Vue rule, its priority there, what this guide does in its place, and why.

| Vue rule | Vue priority | This guide | Why |
|---|---|---|---|
| [Multi-word component names](https://vuejs.org/style-guide/rules-essential.html#use-multi-word-component-names) | Essential | Single-word names are allowed inside a folder (`controls/Button.vue`, `sidebar/Sidebar.vue`). `vue/multi-word-component-names` is off, and `vue/no-reserved-component-names` is on with `htmlElementCaseSensitive: true`. | The folder names the component's context. SFC templates resolve a PascalCase name to the imported component before an HTML element, and the reserved-names rule still catches a name that collides with an element in lowercase. |
| [Base component names](https://vuejs.org/style-guide/rules-strongly-recommended.html#base-component-names) | Strongly Recommended | No `Base`, `App` or `V` prefix. The `controls/` folder marks base components. | The folder already groups base components, and the prefix would repeat it. |
| [Single-file component filename casing](https://vuejs.org/style-guide/rules-strongly-recommended.html#single-file-component-filename-casing) | Strongly Recommended | PascalCase for components; kebab-case, or `[param]` for a dynamic segment, for pages and layouts. | Pages and layouts are named for URLs and frames, and no template writes them as tags. |
| [Element attribute order](https://vuejs.org/style-guide/rules-recommended.html#element-attribute-order) | Recommended | Bindings such as `:label` come before static attributes, and events come last, after `v-text` and `v-html`. Attributes in one group are alphabetical. `vue/attributes-order` is on with this order. | The values that change are read first, and every handler is at the end of its tag. The alphabetical order settles the rest, so the auto-fix gives the same tag in every file. |

See [Components](components.md) for the naming rules and [Pages, Layouts and Routing](routing.md) for page and layout file names.
