# Inline the drawer's Links and Documents add buttons in their headings

**Code:** DEV-0048 · **Spec:** [DEV-0048-spec-inline-the-drawer-s-links-and-documents-add-buttons-in-their.md](DEV-0048-spec-inline-the-drawer-s-links-and-documents-add-buttons-in-their.md)

## Code grounding

- Modify: `web/src/components/ticket/TicketLinks.vue:39-124`: the template gains the Links `h5` with the `+ Add` button; the bottom add row goes; the panel gets an id.
- Modify: `web/src/components/ticket/ItemDetail.vue:150-167` (Links and Documents sections), `:259-264` (the heading count rule), the `@media (max-width: 760px)` block (button touch height).
- Modify: `web/src/components/ticket/SectionEmpty.vue`: italic.
- Delete: `web/src/components/ticket/SectionAddRow.vue`: no user left.

## Confidence

- The Links heading moves into `TicketLinks` because `useAddLink` (`web/src/composables/useAddLink.js:14`) keeps `open` per call, and `begin`, `cancel` and `focusAdd` (which focuses `#add-link`) all live there. Rejected: lifting `useAddLink` into `ItemDetail`, which would move the whole panel's state for one button.
- The count rule in `ItemDetail.vue:259-264` already reaches child components through `:deep(h5 em)`, so changing it there styles both headings. Rejected: a new `SectionHeading` component, which would duplicate the `kd-sec h5` styles for two uses.
- Focus after closing the Add document modal already returns to the opener (`web/src/composables/useOverlay.js:10-18`).

## Global Constraints

- Match the approved mockup in `docs/dev/in-progress/DEV-0048/progress/mockup/` (`index.html#/board/DEV-0004` and `#/board/DEV-0019`): `Links <count> [+ Add]`, `Documents <count> [+ Add]`, italic empty states.
- New CSS class names use whole words. Vue code comments use JSDoc tags where they document props or functions.
- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task or spec reference in code, comments or commit messages. No em dash or en dash in comments.
- `npm run lint`, `npm test` and `npm run build` in `web/` must pass.

## Phase 1: Add buttons in the section headings

### Task 1: Move the add buttons into the headings

**Files:**
- Modify: `web/src/components/ticket/TicketLinks.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`
- Modify: `web/src/components/ticket/SectionEmpty.vue`
- Delete: `web/src/components/ticket/SectionAddRow.vue`

**Interfaces:**
- Consumes: from `useAddLink(code, writes, links)`: `open` (a ref, true while the panel shows), `begin()` (opens the panel and focuses its search field), `cancel()` (closes it and focuses `#add-link`). From `useAddDocument()`: `open(ticket, writes)`, aliased in `ItemDetail` as `openDocument`. From `useMeta()`: `canWrite`.
- Produces: no new exports.

No unit test covers templates in this repo (the Vitest suite in `web/tests/` tests composables), so this task is proven by lint, build and the browser walkthrough in the phase's Testing block.

- [x] **Step 1: TicketLinks template.** In `web/src/components/ticket/TicketLinks.vue`, make the template two root nodes: a new `h5` before the existing `div.dk-links`. Replace the opening of the template:

```vue
<template>
  <h5>
    Links <em>{{ links.length }}</em>
    <Button
      v-if="canWrite && writes"
      id="add-link"
      size="xs"
      class="section-add"
      aria-label="Add link"
      :aria-expanded="open"
      aria-controls="add-link-panel"
      @click="begin"
    >
      <IconPlus /> Add
    </Button>
  </h5>
  <div class="dk-links">
```

Then replace the add row and the panel's opening tag:

```vue
    <template v-if="canWrite && writes">
      <SectionAddRow v-if="!open">
        <Button id="add-link" aria-expanded="false" @click="begin"><IconPlus /> Add link</Button>
      </SectionAddRow>
      <div v-else class="dk-link-panel" role="group" aria-label="Add a link">
```

with:

```vue
    <template v-if="canWrite && writes">
      <div v-if="open" id="add-link-panel" class="dk-link-panel" role="group" aria-label="Add a link">
```

Remove the `SectionAddRow` import. Update the component's top comment so it no longer says the list ends with a form to add one: "The Links heading and the tickets this one is linked to, grouped by how they are linked. ... Where the board may write, each link has a remove button, and the heading's Add button opens a form to add one."

- [x] **Step 2: ItemDetail sections.** In `web/src/components/ticket/ItemDetail.vue`, replace the Links and Documents sections:

```vue
        <div v-if="shown.links?.length || canWrite" class="kd-sec">
          <TicketLinks :links="shown.links || []" :code="shown.code" :writes="writes" />
        </div>
        <div v-if="docs.length || canWrite" class="kd-sec">
          <h5>
            Documents <em>{{ docs.length }}</em>
            <Button
              v-if="canWrite"
              size="xs"
              class="section-add"
              aria-label="Add document"
              @click="openDocument(shown, writes)"
            >
              <IconPlus /> Add
            </Button>
          </h5>
          <div v-if="docs.length" class="dk-docs">
            <DocSection v-for="d in docs" :key="d.path" :doc="d" :root="root" :target="route.query.doc === d.path" />
          </div>
          <SectionEmpty v-else>No documents yet.</SectionEmpty>
        </div>
```

Remove the `SectionAddRow` import.

- [x] **Step 3: Heading styles.** In the same file, replace the count rule:

```css
/* Also styles headings in rendered documents inside a section */
.dk-drawer .kd-sec h5 em,
.dk-drawer .kd-sec :deep(h5 em) {
  margin-left: 6px;
  margin-right: auto;
}
```

with:

```css
/* A section heading reads from the left: the title, its count, then the section's Add button. The deep selectors
   reach the Links heading, which TicketLinks renders, and headings in rendered documents inside a section. */
.dk-drawer .kd-sec h5,
.dk-drawer .kd-sec :deep(h5) {
  justify-content: flex-start;
}
.dk-drawer .kd-sec h5 em,
.dk-drawer .kd-sec :deep(h5 em) {
  margin-left: 6px;
  margin-right: 8px;
}
```

Inside the existing `@media (max-width: 760px)` block of the same file, add:

```css
  /* The heading's Add button keeps a finger-sized hit area on a phone */
  .dk-drawer :deep(.section-add) {
    min-height: 28px;
  }
```

- [x] **Step 4: Italic empty states.** In `web/src/components/ticket/SectionEmpty.vue`, add `font-style: italic;` to `.dk-section-empty`.
- [x] **Step 5: Delete** `web/src/components/ticket/SectionAddRow.vue`, then confirm nothing imports it: `grep -rn SectionAddRow web/src` prints nothing.
- [x] **Step 6: Checks.** `cd web && npm run lint && npm test && npm run build` → each exits 0. Run `npm run format` first if Prettier reports the edited files.
- [x] **Step 7: Commit.** `git add -A web && git commit -m "feat(web): put the drawer's Links and Documents add buttons in their headings"`.

### Testing

- [x] **Unit** · `web/tests/useAddLink.test.js`: `toggle` opens a fresh form and closes an open one without starting it over; the whole Vitest suite stays green (`cd web && npm test`: 126 passed).
- [x] **Feature** · `cd web && npm run lint && npm run build` exit 0; `grep -rn SectionAddRow web/src` finds nothing.
- [x] **Verification** · Spec VP-1, VP-2, VP-3: tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-2, VP-3)*

1. Build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Serve this repo: `./diskette serve --port 7700`, and open http://localhost:7700/board/DEV-0020 at 1440 px wide.
3. Expect the Links heading to read `Links 1 + Add`, with the button right after the count, and the Documents heading `Documents 0 + Add` over an italic "No documents yet.".
4. Click the Links `+ Add`. Expect the add-link panel at the end of the Links section with focus in "Search by code or title", and the button's `aria-expanded` to be `true`. Press Escape. Expect the panel to close and focus to be on the Links `+ Add`.
5. Click the Links `+ Add`, type `parser`, then click `+ Add` again. Expect the panel to close, `aria-expanded` to be `false`, and focus on the button. Press Enter. Expect the panel again with an empty search. Click Cancel. Expect focus back on the button.
6. Tab to the Documents `+ Add` and press Space. Expect the Add document modal. Press Escape. Expect focus back on the Documents `+ Add`.
7. Open http://localhost:7700/board/DEV-0048. Expect `Documents 2 + Add` over the spec and plan rows, and `Links 0 + Add` over an italic "No links yet.".
8. Switch to the dark theme and repeat steps 3 and 7 by eye.
9. Resize to 390 px wide. Expect both buttons on their heading lines and no sideways scroll on the page.
10. Read-only check (VP-3): confirm in the diff that the Links button renders under `canWrite && writes` and the Documents button under `canWrite`.
11. Cleanup: stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-11-01: driven end to end, 0 steps corrected.*
*Needs you: Walkthrough step 6 (a second device), optional.*

### Setup

1. Build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Serve this repo in the foreground: `./diskette serve --port 7700`. Leave it running in that terminal.

### Walkthrough *(covers VP-2, VP-3)*

1. Open http://localhost:7700/board/DEV-0020. Expect `Links 1 + Add` and `Documents 0 + Add` in the drawer, each button right after its count, and "No documents yet." in italics.
2. Click the Links `+ Add`. Expect the add-link panel at the end of the Links section with the cursor in its search field. Click `+ Add` again. Expect the panel to close. Open it once more and press Escape. Expect it to close.
3. Click the Documents `+ Add`. Expect the Add document modal. Press Escape to close it.
4. Open http://localhost:7700/board/DEV-0048. Expect `Documents 2 + Add` over the spec and plan rows, and "No links yet." in italics.
5. Narrow the window to phone width (or open the browser's device toolbar at 390 px). Expect both buttons to stay on their heading lines with no sideways scroll.
6. Optional, needs a second device: stop the server, run `./diskette serve --host <this machine's LAN address> --port 7700` (without `--allow-writes`), and open the address it prints on a phone. Expect no `+ Add` buttons.

### Cleanup

1. Press Ctrl+C in the server's terminal.
