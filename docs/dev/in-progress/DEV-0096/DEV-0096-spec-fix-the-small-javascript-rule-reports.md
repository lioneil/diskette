# Fix the small JavaScript rule reports

Ticket: DEV-0096, part of the epic DEV-0094. The scope is the ticket's, taken from the epic's analysis document; the guide pages are `docs/wiki/coding/javascript/expressions.md`, `async.md`, `naming.md` and `errors.md`.

## Summary

`web/src` clears the small JavaScript reports the style guide's lint config found: 6 nested ternaries, 3 `curly`, 2 `prefer-template` and 3 `camelcase` reports. It also follows three guide rules that no linter checks: `.then` chains become `await`, boolean refs start with `is`, `has` or `can`, and `api/client.js` builds its errors with `Object.assign`. The files' entries for the four lint rules are pruned from `web/eslint-suppressions.json`. The board looks and behaves as before.

## Decisions

- The lint reports, from `npx eslint . --suppressions-location <empty file>` on main at `1c09e61`:
  - `no-nested-ternary`: `composables/useBoardScroll.js:46`, `useBoardView.js:62`, `useBodyEditor.js:311`, `useDrawerStack.js:191`, `usePlanningFilterAnnouncement.js:26`, `useTicketFields.js:48`. Each becomes a lookup object, an `if` with early returns, or a small named helper, whichever reads plainest at that site.
  - `curly` (`multi-line`): `useBodyEditor.js:283`, `usePlanningNavigation.js:34`, `useTicketWrites.js:217`. A one-line `if` either joins onto one line or takes braces.
  - `prefer-template`: `api/files.js:5`, `useDocumentLabel.js:31`. Template literals.
  - `camelcase`: `api/sprints.js:12` and `api/tickets.js:21` (`expected_hash`), `useAddDocument.js:49` (`doc_kinds`). The API's snake_case field is read or written once at the boundary and held in a camelCase name, and a key written back to the wire is a computed string key, `{ ['expected_hash']: expectedHash }`: `camelcase` reports a bare snake_case key, and Prettier unquotes a quoted one. The wire format does not change.
- The `.then` chains become `async`/`await`: `useSprints.js:37,55`, `useMeta.js:16`, `useBodyEditor.js:319`, and the two write queues `useBacklogMoves.js:172` and `useTicketWrites.js:63`. The analysis listed five; `useTicketWrites.js:63` is the same queue idiom as `useBacklogMoves.js:172` and is converted with it so the two read alike. A queue keeps its order: the new work starts only after the previous promise settles, and a rejection of the previous one is still swallowed before the new work runs.
- Boolean refs: the 22 `ref(true|false)` names in `src/composables/` that lack the prefix are renamed. The analysis counted 23; a grep of `src/` finds 22, and no `.vue` file holds one. The returned key takes the new name, and every component and test that reads it is updated. The names:

  | File | Old | New |
  |---|---|---|
  | `useAddLink.js:14`, `useDropMenu.js:26`, `useSprintChip.js:51` | `open` | `isOpen` |
  | `useBodyEditor.js:80`, `useTitleEdit.js:10` | `editing` | `isEditing` |
  | `useBodyEditor.js:82` | `needsMarkdown` | `isMarkdownNeeded` |
  | `useBodyEditor.js:87` | `linkOpen` | `isLinkOpen` |
  | `useBodyEditor.js:90` | `hadLink` | `hasLink` |
  | `useCopyFeedback.js:6` | `done` | `isCopied` |
  | `useDocumentDrawer.js:34` | `byReader` | `isOpenedByReader` |
  | `useDocumentFile.js:24` | `loading` | `isLoading` |
  | `useDoneWindow.js:33` | `showAll` | `isShowingAll` |
  | `useDrawerStack.js:110` | `dragging` | `isDragging` |
  | `useDrawerStack.js:184` | `animate` | `isAnimating` |
  | `useLivePulse.js:7` | `ringing` | `isRinging` |
  | `useLiveUpdates.js:16` | `connected` | `isConnected` |
  | `useNewTicket.js:18`, `useSprintDialog.js:31` | `busy` | `isBusy` |
  | `useRetryButton.js:8` | `working` | `isWorking` |
  | `useSprints.js:11` | `loaded` | `isLoaded` |
  | `useTicket.js:8` | `notFound` | `isNotFound` |
  | `useToggle.js:5` | `on` | `isOn` |

  Props, emitted events, CSS classes and `data-*` attributes keep their names; only script bindings and the composables' returned keys change.
- `api/client.js` builds both of its errors with `Object.assign(new Error(message), { ... })`: `fail` (`hint`, `code`, `status`, `hash`, `content`) and the unreachable-server error in `request` (`hint`, `offline`). The fields and their values do not change.
- Only the entries of the four lint rules are pruned, with `npx eslint --prune-suppressions`. Entries of other rules in the same files stay.
- `func-style`, object literal methods and JSDoc in these files are left for DEV-0097 and DEV-0098.

## Acceptance Criteria

1. `npx eslint . --suppressions-location <empty file> --format json` reports 0 `no-nested-ternary`, `curly`, `prefer-template` and `camelcase` messages, and `web/eslint-suppressions.json` holds no entry for those four rules.
2. `grep -rnE '\.then\(' web/src` finds nothing.
3. Every `ref(true)` and `ref(false)` in `web/src` is assigned to a name starting with `is`, `has` or `can`, and each composable returns the renamed key.
4. `web/src/api/client.js` assigns no field to an `Error` after it is created, and `npm run lint:types` reports no error in `src/api/client.js`.
5. `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` each exit 0.
6. The board behaves as before: the sprint chip popover, the body editor (edit, Visual and Markdown tabs, link popover), a title edit, the new ticket dialog, copy feedback, the live dot and offline banner, the Done lane's show all toggle, the document drawer, and the drawer resize all work.

## Verification Plan

### VP-1: The lint reports are gone (covers AC 1, 5)

- **Preconditions:** the branch, with `npm ci` run in `web/`.
- **Expectations:** the four rules report nothing even with suppressions ignored, their entries are pruned, and the whole lint and test run is green.
- **Verified when:** the JSON report counted by rule shows 0 for the four rules, `grep -cE '"(no-nested-ternary|curly|prefer-template|camelcase)"' web/eslint-suppressions.json` prints 0, and `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` exit 0.

### VP-2: The unlinted rules hold (covers AC 2, 3, 4)

- **Preconditions:** VP-1 holds.
- **Expectations:** no `.then` chain is left, every boolean ref carries the prefix, and the client's errors are built with `Object.assign`.
- **Verified when:** `grep -rnE '\.then\(' web/src` prints nothing; `grep -rnE '(const|let) \w+ = (ref|shallowRef)\((true|false)\)' web/src | grep -vE '(const|let) (is|has|can)[A-Z]'` prints nothing; `grep -nE 'err\.\w+ =' web/src/api/client.js` prints nothing; and `npm run lint:types` lists no `src/api/client.js` error.

### VP-3: The board behaves as before (covers AC 6)

- **Preconditions:** VP-1 holds; a binary built from the branch serves this repository's board.
- **Expectations:** each feature whose composable changed works as on main.
- **Verified when:** in the browser, the sprint chip opens its popover and its filter toggles; a ticket body enters edit mode, switches Visual and Markdown tabs, opens and applies the link popover; a title edit saves; the new ticket dialog creates a ticket; a copy button shows its copied state; the Done lane's show all toggle flips; a document opens in the document drawer; the drawer resizes by drag; the live dot and offline banner follow the server going away and coming back; and the console shows no new error.
