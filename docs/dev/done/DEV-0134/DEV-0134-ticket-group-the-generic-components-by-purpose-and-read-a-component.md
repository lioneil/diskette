---
title: Group the generic components by purpose and read a component's tier from its imports
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, lint, components]
points: 5
parent: DEV-0094
sprint: SPRINT-0003
created: 2026-11-06T11:19:18+08:00
updated: 2026-11-06T14:01:48+08:00
links: {blocks: [DEV-0106]}
resolved: 2026-11-06T14:01:48+08:00
rank: 17408
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. Decided with the user on 2026-11-06 while starting DEV-0106: a component's tier is a property it has, read from its imports, and the generic folders group components by purpose. The guide today names `controls/`, `containers/`, `icons/`, `illustrations/` and `animations/` as the atomic folders, but half of `controls/` and a third of `containers/` already compose other components (`ControlLabel` renders `Block`, `Modal` renders `Flex` and `ModalHeader`), so a folder cannot say what a file may render. DEV-0106 migrates `controls/`, so this ticket comes first.

### Tiers

- **Atom:** imports no component and renders native HTML elements configured for the app: ARIA attributes, automatic ids, accessible names, where they apply. `Button`, `Block`, `Flex`, `Kbd`, `StatusDot`. A component that draws an icon imports it, so it is a molecule.
- **Molecule:** composes atoms and the allowed native elements (`input`, `textarea` and the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code`, `a`), and has one purpose. `TextField` is the model.
- **Organism:** composes molecules and can have more than one purpose. It renders no native element and writes no bespoke override class. A look the primitives do not give belongs to a molecule, such as a `Toolbar` for any horizontal strip. Text elements stay allowed in organisms until they become atoms, which is out of this ticket.
- Atoms and molecules are built when a migration ticket needs them, in that ticket. A missing `Divider` is created where the separator is converted.

### Folders by purpose

Vuetify's component categories suggest the names; they do not decide them. Each folder can hold atoms and molecules.

| Folder | Purpose | Components after the move |
|---|---|---|
| `containers/` | containment: boxes, lists, overlays, menus, strips | `Block`, `Flex`, `Grid`, `List`, `ListItem`, `Modal`, `ModalHeader`, `ModalBody`, `ModalFooter`, `Popover`, `Scrim`, `DropMenu` and `Chip` (from `controls/`), `SheetGrabber` (from `controls/`) |
| `controls/` | form inputs and controls | `TextField`, `TextArea`, `SearchInput`, `RadioGroup`, `RadioOption`, `ControlLabel`, `ControlField`, `ControlHint`, `ControlErrorMessages`, `ControlSelection`, `ControlGroup`, `SelectButton`, `Button`, `CloseButton`, `OverflowButton`, `CopyButton`, `ResizeHandle` |
| `feedback/` (new) | states, alerts, progress and confirmations | `EmptyState` (from `containers/`), `EmptyMessage`, `SkeletonLines`, `Banner`, `Badge`, `Toaster`, `InfoNote`, `StatusDot`, `ConfirmDialog` (from `controls/`) |
| `display/` (new) | data and display | `PlainTable`, `TableHead`, `TableBody`, `TableFoot`, `TableRow`, `TableCell` (from `containers/`), `Kbd`, `KeyCombo`, `SectionLabel`, `VisuallyHidden` (from `controls/`) |
| `images/` (new) | images, beside `icons/` and `illustrations/` | `Avatar`, `AvatarLabel` (from `controls/`) |
| `animations/`, `icons/`, `illustrations/` | unchanged | unchanged |

A folder is created when its first component arrives: `selection/` waits for `ButtonGroup` and `Toolbar` and `Divider` arrive in `containers/` with DEV-0106. Later dialogs such as `PromptDialog` and `AlertDialog` go in `feedback/` beside `ConfirmDialog`.

### Scope

- **The guide, in `codrasil/coding`** (clone at `/storage/development/codrasil/coding`, through a pull request): `vue/structure.md` ("A component's tier decides its folder" becomes the tier rule above and the purpose folders), `vue/components.md` (the atomic folders in "Only controls render native elements" and "Higher tiers compose layout primitives", plus the organism rule and the `Toolbar` example) and `vue/linting.md` (the config and the new local rule). Then `install.sh` refreshes `docs/wiki/coding/` here.
- **The move:** `git mv` each file in the table, with every import, test and doc reference at the old path updated. No file changes apart from its imports.
- **Lint:** a local rule reports, in a generic folder file that imports a component, every native element a molecule may not render (the layout, grouping and control elements the `vue/no-restricted-html-elements` blocks list). A file that imports no component stays free. The folder globs in `web/eslint.config.js` (the `ignores` of the restricted elements block and the block for the atomic folders) and `local/import-direction`'s folder tiers follow the new folders. The new rule's reports in files that later tickets migrate go into `web/eslint-suppressions.json` for those tickets to clear.
- **Tickets:** the open DEV-0094 children (DEV-0106 to DEV-0110, DEV-0113, DEV-0118) name moved files by their new paths.

**Done when:** the guide's pull request is merged and installed here; every file in the table is at its new path with no import or reference left at an old one; the local rule has tests and reports a layout element in a component that imports another, and none in one that does not; `npm run lint`, `npm test` and `npm run build` pass; and the board looks and behaves as before, which the user checks.
