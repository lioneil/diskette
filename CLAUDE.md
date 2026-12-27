# CLAUDE.md

> [!IMPORTANT]
> **Every code review brief includes [`docs/wiki/work/review-checklist.md`](docs/wiki/work/review-checklist.md) verbatim.** This covers the whole-ticket review, each task review, and any other reviewer agent. Paste the whole page into the brief: a pointer or a summary is not enough. The reviewer reports each breach of it as a finding, including a breach the spec or plan decided on.

## Commits

Conventional Commits, subject line only. No trailers and no AI attribution of any kind. A commit that files tickets also stages `.diskette/sequence`, which `diskette new` advances. A direct push to `main` changes only `docs/`, `.diskette/` and the Markdown files at the root, which CI never checks; every other change goes through a pull request, and the pre-push hook refuses the rest.

## Team

This repo keeps `.diskette/team.yml` out of git through `.git/info/exclude`, so the team stays off the public repo while other projects commit theirs. In a fresh clone, run once:

```
printf '.diskette/team.yml\n' >> .git/info/exclude
go build -o /tmp/diskette ./cmd/diskette
/tmp/diskette team add <username> --name "<full name>"
/tmp/diskette whoami <username>
make hooks
```

## Story points

Estimate tickets on the Fibonacci scale: 1, 2, 3, 5, 8 or 13. At 8, look for natural breaking points and split the ticket, or accept the 8 when it does not divide cleanly. At 13, break the ticket down before starting it. The details are in `docs/wiki/work/story-points.md`.

Points are a relative size of the perceived implementation effort, of which time is one aspect; hours only plan capacity. With agents, one point is about 30 minutes of joint time (agent work plus the user's reviews), so an 8 is about 4 hours. Without agents it is 1 to 2 hours, so an 8 is one to two days. SPRINT-0004 measured the agent rate on feature work; SPRINT-0003's migration work ran at about half of it.

Raise a ticket's points on the day work joins it or it reopens, to the size of the whole work. When that rework would take it past 8, file the rework as its own ticket.

Before pointing a sweep or close-out ticket, audit the code it covers. Titles like "follow the icons guide" or "close out the migration" have hidden a 73-call-site sweep and a whole ticket of undone work.

## Sprints

Sprints are one week, with about 45 points committed. 40 hours at 2 points an hour is 80; about 75% of a day goes to ticket work, which leaves 60; work found during a sprint has added about a third to the commitment, which leaves 45. Take 1 point off for each hour under 40 the user can give the week. The retros' lessons are in `docs/wiki/work/retro-lessons.md`.

## Approvals

A design the user started or approved (the decisions, the mockup, the shapes) covers every component, prop, event, composable and focus step needed to build it. Record such a detail in the plan, and in the spec's Amendments when it adds behaviour, and build it without asking again. Ask again only for new scope, a different architecture, or a visible change the approved mockup does not show.

## Mockups

Before making a UI mockup, read `docs/wiki/work/mockups.md` and start from its template. It is the standard for every mockup: controls styled like the board, a "Your choices" card with a Copy choices button, and a check that the page loads from disk in a normal browser.

## Testing effort

By default, work adds no test. A test is added when a bug has regressed and has been met twice, and in these cases:

- **Frontend: minimal.** A test case is opened only when the UI is tricky.
- **Backend: conservative.** A test case is opened only when the logic is critical to the business.
- **Negative paths:** a test case covers one only when it matters that the case is handled correctly.

## Review phase

The hand-off to the user runs no long test suites and no linters. Review can take several rounds with the user, from small details to large refactors, and each round goes straight back to the user. The full test suites and linters run after the user signs off, before the push, and in the pull request's checks.

## Lessons for agent briefs

Each line comes from a regression a final review or the user caught. Every implementation brief includes them, and the lessons under Briefs and premises, Tests and Testing guides in `docs/wiki/work/retro-lessons.md`.

- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
- When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it.
- A claim that the code "already does X", in a spec, shape or brief, cites the file and the function that does it.
- A prop that a factory declares comes from that factory, with no exception. When the factory cannot express the prop, the plan gives the factory its argument; when that is impossible, the plan asks the user before the build. An existing file that breaks the rule is debt: cite the rule, never the file.
- A brief lists every visible change the user approved; any other visible difference is a regression to fix.
- A UI brief lists the states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out, so CSS with no effect passes the unit suite.
- A claim about a library's behaviour, in a spec, plan or brief, is proven by running it with the version the repo pins.
- Servers run in the foreground and are stopped before the agent finishes; none is left running.
- Branch from an up-to-date `origin/main`, and push a ticket-filing commit before branching from it.
- When work changes any string on a surface (a modal, a page, a card), reread every string on it and run the prose pass on all of them: one sentence shape per role, no reminder repeated across sections, no fact the control already shows. The brief quotes the surface's whole copy.

## Coding standards

Before writing or reviewing code, read `docs/wiki/coding/README.md` and the guide for the stack you are touching: `docs/wiki/coding/vue/` for `web/`, on top of `docs/wiki/coding/javascript/`. The folder is an installed copy of the `codrasil/coding` guides, replaced on every install, so never edit it here: changes go to the `codrasil/coding` repository and come back through `install.sh`.

## Code grounding

A plan's `## Code grounding` lists every file the work creates or changes, and under each Create or Modify line the result of every check below that applies to it, naming the existing file and function it mirrors. Leave out a check that cannot apply (a Go file has no props); a check that applies and is not written is a plan defect, and a brief carries the results to the implementer. `.diskette/templates/docs/plan.md` scaffolds the lines.

1. **Props.** A prop that a factory in `web/src/props/` declares comes from that factory, and `local/props-from-factory` fails a component that writes one by hand. A factory holds one concept that two or more components share, as Vuetify's `makeTagProps` does, and a component spreads each concept it draws, whatever its family: `makeTagProps` (`tag`, the element to render), `makeGapProps` (`gap`, the space between children), `makeDisabledProps` (`disabled`), `makeHintProps` (`hint`, help text under a control), `makeColorProps` (`color`), `makeVariantProps` (`variant`), `makeItemsProps` (`items`, `itemTitle`, `itemValue`) and `makeSearchableProps` (`searchable` and `searchAriaLabel`, a menu's search field and its name). A family factory is made of concept factories and its own keys: `makeLayoutProps` (`makeTagProps` and `makeGapProps`) for `Flex`, `Grid` and `List`, and `makeControlProps` (`label`, a form control's visible name, `errorMessages`, `hideDetails`, `makeDisabledProps` and `makeHintProps`) for the form controls. A component never spreads a factory whose props it does not draw. A component passes the defaults it changes in the factory's argument, as plain values by prop name, as Vuetify's factories take them; a function returning a typed list, as the `items` default, narrows the prop's type. A key written again after the spread is never the way. A prop with another meaning takes another name: an accessible name is the `aria-label` attribute, which a component takes as a plain attribute (through `useSplitAttrs` when it belongs to an inner element), and declares as `ariaLabel` only when it also shows the name, hands it to two elements, or binds it where its other attributes never reach; `<part>AriaLabel` names one part; `text` is visible text the component draws. Names match Vuetify's. A component that wraps another passes the shared props through, as `FieldChip.vue` passes `itemTitle` and `itemValue` to `DropMenu`. No exception. When the factory cannot express the prop, the plan gives the factory its argument; when that is impossible, the plan asks the user before the build. An existing file that breaks the rule is debt: cite the rule, never the file.
2. **Reuse.** The existing component, composable or helper that already does the job, or the closest one, with its file and function; when the work makes a new one, why the existing one does not fit.
3. **Tier and composition.** Atom, molecule, container or page; the atoms and containers it is made of; no native element where a control or a container exists; a new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`.
4. **Classes.** Each class is named after its component in whole words, and its kebab-case name is searched in `web/src` before it is used, so `local/no-shared-class` passes.
5. **Events and docs.** `defineEmits` with a call-signature `@type`, a JSDoc comment on every `defineProps` key, and `@param` and `@returns` on every composable and helper.
6. **Composable state.** Shared state at module level, watchers created once in a detached `effectScope`, timers and listeners released with `onScopeDispose`, as the composable it mirrors does.
7. **Storage.** A browser storage key is added to `PREFERENCES` in `web/src/preferences.js`, and restoring it keeps the default for any part it cannot read.
8. **Icons.** An existing icon in `web/src/components/icons/` is checked first; a new one is a Lucide icon in the format `docs/wiki/coding/vue/icons.md` gives.
9. **Shared defaults.** When a shared default or signature changes, every caller that spelled out the old value or relied on it.
10. **Tests.** Whether the change needs a test under Testing effort, and when it does, the case it meets and the existing test file it extends, or the new one.
11. **Layers.** Which of the server (`internal/`), the API, the CLI, the MCP tools and the web board change; for each that does not, the function that already does the job.

## Feature tickets

Every new feature ticket carries a `### Feature checklist` section, before Out of Scope, with one `####` subsection per item below. Each subsection says what the feature does for that item, or reads a bare `N/A` when the item does not apply, or `Unchanged` when the feature leaves it as it is. The checklist exists so a feature ships complete: nothing in it is left for a later ticket to discover. `.diskette/templates/feature.md` scaffolds the headings, and the bullets below say what each item asks for.

- **Settings entry**: what the user can configure, where it appears in the Settings modal, its default, and where it is stored (browser storage, `.diskette/config.yml`, `.diskette/local.yml`).
- **Keyboard shortcut**: the key that runs it, checked against the browser's reserved keys and the board's existing shortcuts, and its row in the Keyboard shortcuts modal.
- **Context menu entry**: which context menu it adds to (a card's, the drawer's, a lane's), the item's label, icon and position in that menu, and its keyboard path (the Menu key or Shift+F10 opens the menu where a mouse would right-click).
- **Keyboard navigation**: how every control is reached and operated without a mouse: Tab order, arrow keys (a dropdown changes its value with the arrows without opening, like a native select), Enter, Space, Escape, and where focus goes after each action.
- **Accessibility**: accessible names and roles, focus visibility, live announcements, color contrast in both themes, and reduced motion.
- **Components and styling**: which existing components and Gesso classes it reuses, which new ones it needs and why, and the mockup the user approves before the UI is built.
- **Responsive layout**: how it looks and works at 1440 px and at 390 px, with no sideways page scroll.
- **Read-only board**: what a viewer without write access sees (`can_write` false), and what the server refuses.
- **Empty, loading and error states**: the copy for each, and the toast wording for each change.
- **Live updates**: how a change from the CLI, an agent or another browser appears, and what happens on a conflicting save.
- **CLI, MCP and API parity**: the matching command, MCP tool and `/api/v1` route, or why the feature is browser only.
- **Bulk operations**: whether the action applies to several selected tickets at once, how they are selected, where the action for a selection appears, and how a partly refused batch is reported; or why a selection makes no sense for it.
- **Documentation**: the `--help` text, README or wiki pages the feature changes.

## Tickets and pull requests

- Every pull request body follows `.github/pull_request_template.md`. Read it before opening one, write the body in its sections and order, delete the sections that do not apply, and tick each box under **Checks** and **Before merge** only for what you ran or confirmed in this branch. The title is a Conventional Commits subject. `gh pr create --body-file` and `--body` skip the template, so build the body file from it; never open a pull request with a free-form body.
- Before opening a pull request, check the branch against the ticket's bar, which is every Acceptance Criterion of a feature's spec, a bug's **Expected result**, or every line of a task's or an epic's **Done when**. When part of it will not be in the branch, say so before opening the pull request, and split the ticket then, before the merge.
- A `file:line` reference in a ticket also names what is on that line: the function, selector, class or element. Line numbers change with every merge, and the name finds the line again.
- Link one ticket as blocking another only when its code needs the other's. A preferred order goes in the epic's work order.

## Code in documents

Code, commands, their output and pseudo-code go in fenced code blocks, one command or line per line, indented to show nesting. Inline backticks hold a single name only: a file, a function, a prop, a class, a flag or a key. This applies to tickets, specs, plans and their User Testing Guides, wiki pages, briefs, shapes files, pull request bodies and chat replies that show code.

In a numbered step, the sentence says what to do and the block follows, indented under the step so it stays part of it. A `&&` chain is split into one command per line, and a component shape is a tree with one element per line, its props in parentheses and its class after a dot.

````markdown
1. Make a scratch project:

   ```
   mkdir /tmp/scratch
   cd /tmp/scratch
   diskette init --key ST --name Start
   ```

2. Try a start of tomorrow, and expect the refusal:

   ```
   error: start 2026-11-21 is after today
   hint: an active sprint has already started
   ```
````
