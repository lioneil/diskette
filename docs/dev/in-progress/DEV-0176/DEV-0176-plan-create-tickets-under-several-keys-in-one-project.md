# Create tickets under several keys in one project

**Goal:** Let a project list several keys and file tickets under any of them from the CLI, MCP, the API and the New ticket modal, each key with its own counter.

**Architecture:** `Keys` and `HasKey` on `config.Config` give every layer the project's keys. One store helper reads and writes `.diskette/sequence` as a bare number or as one line per key, and `mint`, the health check and fix, and the importer all go through it. A `Key` field on `domain.NewTicket` is filled by each create path, and `Keys` on `api.Meta` feeds the modal's Key field and the Settings line.

**Tech stack:** Go with cobra and the MCP Go SDK; Vue 3 with Vitest.

## Global constraints

- Before writing code, read `docs/wiki/coding/README.md`; for `web/`, also `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/`.
- A project with one key and no `project.keys` sees no change: `.diskette/sequence` stays a bare number, and every message, help line and screen reads as today.
- Approved visible changes: with more than one key, a Key field beside Epic on the last row of the New ticket modal, and the Settings modal's This board line naming every key with "(default)" after the default. Any other visible difference is a regression.
- Commit subjects are Conventional Commits, subject only, with no trailer or attribution of any kind. Source, comments, test names and commit messages never name the ticket, a phase, a task, an acceptance criterion or a path under `docs/dev/`.
- No em dash or en dash in any file or message.
- Go checks, all three before each commit:

  ```
  test -z "$(gofmt -l $(go list -f '{{.Dir}}' ./...))"
  go vet ./...
  go test ./...
  ```

- Web checks, from `web/`, before each web commit:

  ```
  npm run lint
  npm run lint:rules
  npm test
  ```

## Code grounding

- Modify: `internal/config/config.go`: `Project` gains `Keys`; new methods `Keys` and `HasKey`; `Validate` checks the keys and refuses SPRINT; `InitAt` refuses SPRINT before writing.
  - Reuse: `keyPattern` and the `bad` closure in `Validate` give the messages their shape; `HasColumn` and `HasType` (one-line `slices.Contains` methods) are the shape of `HasKey`.
  - Shared defaults: `Project.Key` keeps its meaning as the default key. Its readers are `mint` in `internal/domain/create.go`, `sequence` in `internal/health/health.go`, `Run` in `internal/importer/importer.go`, the meta handler in `internal/httpserver/api.go` and `initCmd` in `internal/cli/init.go`; each is listed below with its change, and `initCmd` keeps reading `Project.Key` for its output.
  - Tests: extends `internal/config/config_test.go`; core.
  - Layers: server only; the CLI, MCP, API and web read the keys through `Keys`.
- Create: `internal/store/sequence.go`: `ReadSequence` and `WriteSequence`, the one parser and writer of `.diskette/sequence`.
  - Reuse: `Write` in `internal/store/file.go` writes the file. No parser exists: `mint` in `internal/domain/create.go`, `sequence` in `internal/health/health.go` and `plan.sequence` in `internal/importer/importer.go` each read the whole file as one number, so a new helper takes their place. It takes plain values, since `internal/config` imports `internal/store`.
  - Tests: extends `internal/store/store_test.go`; core.
  - Layers: server only.
- Modify: `internal/domain/create.go`: `NewTicket` gains `Key`; `Create` defaults and checks it; `mint` takes the key.
  - Reuse: the `first` list of checks in `Create`, and the shape of `checkType`, for a new `checkKey`; `fail.New` with `fail.Validation`, a message and a hint; the join with " and " in `ticketFile` in `internal/domain/renumber.go` for the list of keys in the hint.
  - Shared defaults: `mint` takes the key as its one argument; its callers are `Create` in `internal/domain/create.go` and `freeCode` in `internal/domain/renumber.go`, both changed here.
  - Tests: extends `internal/domain/domain_test.go`; core.
  - Layers: server; the CLI, MCP and API pass `Key` through.
- Modify: `internal/domain/renumber.go`: `renumber` passes the old code's key to `freeCode`, which passes it to `mint`.
  - Reuse: `renumber` already holds the old code as `old`.
  - Tests: extends `internal/domain/domain_test.go`, beside `TestRenumberAFolderOfItsOwn` and `TestDoctorRenumbersTheLaterDuplicate`; core.
- Modify: `internal/health/health.go`: `sequence` checks each key's counter.
  - Reuse: `highest` already takes the key.
  - Tests: extends `internal/health/health_test.go`, beside `TestFixMergesASplitRaisesTheSequenceAndRepairsALink`; core.
- Modify: `internal/health/fix.go`: `raise` sets only the key of the code it is given.
  - Tests: the same health test; core.
- Modify: `internal/importer/importer.go`: `Run` accepts any project key, and `plan.sequence` raises that key's counter.
  - Tests: extends `internal/importer/importer_test.go`, beside `TestImportRefusesBeforeWritingAnything`; core.
- Modify: `internal/cli/new.go`: a `--key` flag. `internal/cli/init.go`: the `--key` help line.
  - Tests: none new; `Create` is tested in `internal/domain`, and the Manual runs the commands.
- Modify: `internal/mcpserver/tools.go`: `createInput` gains `Key`; `ticketCreate` passes it; `internal/mcpserver/server.go`: the `ticket_create` description.
  - Tests: extends `internal/mcpserver/server_test.go`, beside the `ticket_create` call near its line 189; peripheral.
- Modify: `internal/httpserver/writes.go`: `createRequest` gains `Key`; `create` passes it. `internal/api/api.go`: `Meta` gains `Keys`. `internal/httpserver/api.go`: the meta handler fills `Keys`.
  - Tests: extends `internal/httpserver/writes_test.go` and `internal/httpserver/api_test.go`; peripheral.
- Modify: `web/src/api/meta.js`: the `Meta` typedef gains `keys` and says what `key` is now.
  - Events and docs: JSDoc only.
- Modify: `web/src/composables/useNewTicketModal.js`: a `key` field, a `key` menu, `hasKeys`, and `key` in the create fields.
  - Reuse: the field and menu handling already there (`menus`, `chosen`, `pick`, `isDisabled`); the menu items have a key, a label and a checked flag, as `mark` in `web/src/composables/useFieldMenus.js` builds them. The key menu is built in the composable, as `parentItems` is, since only this modal picks a key.
  - Composable state: `form` is module-level state already; the key is reset in `open`, so no watcher is added.
  - Events and docs: the `@returns` JSDoc gains `form.key`, `menus.key` and `hasKeys`.
  - Storage: none; the modal remembers no key.
  - Tests: extends `web/tests/useNewTicketModal.test.js`; peripheral.
  - Layers: web; the create route takes the key once Task 2.6 is in.
- Modify: `web/src/components/board/NewTicketModal.vue`: `rows` becomes a computed that adds the Key field to the Epic row when `hasKeys` is true.
  - Props: none new; the Key field is a `SelectField` with the props the other fields pass (`id`, `label`, `name`, `items`, `value`, `disabled`).
  - Reuse: `SelectField` in `web/src/components/controls/SelectField.vue`, whose closed button steps the choice with Up and Down and emits `step`.
  - Tier and composition: container (the modal); no new component.
  - Classes: none new.
  - Icons: none; the Key field has no prepend glyph, as Assignee and Sprint have none.
  - Tests: covered by the composable tests and the browser check; peripheral.
- Modify: `web/src/components/settings/SettingsModal.vue`: the This board line lists the keys.
  - Reuse: `listed` from `web/src/composables/useFormat.js`, which gives "key DEV" for one item and "keys DEV (default) and ABC" for two.
  - Classes: none new; the line keeps `settings-modal-detail`.
  - Tests: extends `web/tests/SettingsModal.test.js`; peripheral.
- Create (ignored by git): `docs/dev/in-progress/DEV-0176/progress/mockup/index.html` and its `styles/` folder: the static mockup for review.
  - Reuse: the shape of DEV-0060's `progress/mockup/index.html`, which links copied stylesheets and holds the page inline.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-13, AC-14, AC-15 | VP-1, VP-4 | Tasks 2.1, 2.2, 2.6; `internal/config/config_test.go`, `internal/store/store_test.go`, `internal/httpserver/api_test.go` |
| US-2 | AC-6, AC-7, AC-12, AC-28 | VP-2, VP-4, VP-10 | Tasks 2.3, 2.6, Phase 3 Manual; `internal/domain/domain_test.go` |
| US-3 | AC-8, AC-9, AC-10, AC-12 | VP-3 | Task 2.6; `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go` |
| US-4 | AC-12, AC-22, AC-23, AC-24, AC-25, AC-26 | VP-8 | Task 3.1; `web/tests/useNewTicketModal.test.js` |
| US-5 | AC-11, AC-29 | VP-2, VP-3 | Tasks 2.3, 2.6; `internal/domain/domain_test.go` |
| US-6 | AC-20, AC-21, AC-30 | VP-7 | Task 2.5; `internal/importer/importer_test.go` |
| US-7 | AC-16, AC-17, AC-18, AC-19, AC-31 | VP-5, VP-6 | Tasks 2.3, 2.4, review fixes; `internal/health/health_test.go`, `internal/domain/domain_test.go` |
| US-8 | AC-2, AC-27 | VP-1, VP-9 | Tasks 2.6, 3.2; `web/tests/SettingsModal.test.js` |

## Phase 1: Mockup of the Key field

A static page showing the New ticket modal with the Key field and the Settings line, for the user's review. Phase 3 starts only after the user approves it; Phase 2 runs alongside.

### Task 1.1: Static mockup

**Kind:** peripheral (a static review page, never shipped)
**Breaking cases:** a ten-letter key such as PLATFORM01 in the menu at 390 px, which targets a trigger or menu too narrow for the label; the open Key menu on the last row at 390 px, which targets a menu that runs past the bottom of the window.

**Files:**

- Create: `docs/dev/in-progress/DEV-0176/progress/mockup/index.html`
- Create: `docs/dev/in-progress/DEV-0176/progress/mockup/styles/` (copies of the board's stylesheets)

- [x] **Step 1: Copy the styles.** Copy the board's tokens and the styles of `Modal`, `ModalBody`, `ModalFooter`, `TextField`, `SelectField`, `Button`, `Grid` and the Settings card from `web/src` into `progress/mockup/styles/`, so the mockup looks like the board today.
- [x] **Step 2: Build the modal frames.** The New ticket modal as today (Title; Type and Priority; Lane and Assignee; Points and Sprint; Epic alone), and the same modal with keys DEV, ABC and PLATFORM01: Epic and Key share the last row, Key reads DEV. A third frame shows the Key menu open, DEV checked.
- [x] **Step 3: Add the switches.** A Compare to today switch that hides the Key field, a Light and Dark theme switch, and a 1440 px and 390 px width switch. At 390 px the rows stack in one column.
- [x] **Step 4: Build the Settings frame.** The This board card reading "Diskette, keys DEV (default) and ABC", and with the compare switch on, "Diskette, key DEV".
- [x] **Step 5: Hand it to the user.** Give the absolute path of `index.html`; nothing is committed, since `progress/` is ignored by git.

### Testing

- [x] **Unit** · N/A: a static page with no code under test.
- [x] **Feature** · N/A: a static page.
- [x] **Verification** · The user approved the mockup (2026-11-20, no changes); the approval date and any change they asked for are recorded at the top of Phase 3.

##### Manual *(covers no VP; it gates VP-8 and VP-9)*

1. Open the file in a browser:

   ```
   xdg-open /storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0176/progress/mockup/index.html
   ```

2. Expect the two-key modal to show Epic and Key on the last row, Key reading DEV.
3. Switch to 390 px and expect every field in one column with no sideways scroll, and the open menu inside the window.
4. Switch to Dark and expect the same layout with the dark tokens.

## Phase 2: Keys on the server, CLI, MCP and API

Every create path files under any of the project's keys, each key counts on its own, and check, fix, renumber and import follow the keys. This slice ships on its own: the CLI and the API work before the board shows a Key field.

### Task 2.1: Config keys

**Kind:** core (config validation every command depends on)
**Breaking cases:** keys listed as ABC then DEV with DEV the default, which targets code that takes the first listed key as the default; SPRINT in `project.keys` only, which targets a check that looks at `project.key` alone.

**Files:**

- Modify: `internal/config/config.go` (`Project`, `Validate`, `InitAt`, new `Keys` and `HasKey`)
- Test: `internal/config/config_test.go`

**Interfaces:**

- Consumes:

  ```go
  var keyPattern = regexp.MustCompile(`^[A-Z][A-Z0-9]{1,9}$`)
  func InitAt(dir, key, name, root string) (*Config, error)
  ```

- Produces:

  ```go
  type Project struct {
      Key  string   `yaml:"key"`
      Keys []string `yaml:"keys,omitempty"`
      Name string   `yaml:"name"`
  }

  // Keys returns project.keys when it is set, else project.key alone.
  func (c *Config) Keys() []string

  // HasKey reports whether key is one of the project's keys.
  func (c *Config) HasKey(key string) bool
  ```

- [x] **Step 1: Write the tests.**
  - `TestKeysDefaultToTheProjectKey`: after `Init` with key DEV, `Keys` returns DEV alone, and `HasKey` accepts DEV and rejects ABC.
  - `TestKeysListEveryKeyInItsOrder`: a config with key DEV and keys ABC, DEV loads, and `Keys` returns ABC then DEV.
  - `TestValidateRejectsBadKeys`, a table whose messages are exact:

    ```
    key SPRINT              -> config.yml project.key: SPRINT is reserved for sprint codes
    keys [DEV, abc]         -> config.yml project.keys: abc must be 2 to 10 capital letters or digits, starting with a letter
    keys [DEV, ABC, ABC]    -> config.yml project.keys: ABC appears twice
    key DEV, keys [ABC]     -> config.yml project.keys: must include project.key DEV
    keys [DEV, SPRINT]      -> config.yml project.keys: SPRINT is reserved for sprint codes
    ```

  - `TestInitRefusesSprintAsAKeyBeforeWriting`: `Init` with key SPRINT fails with a validation error whose message and hint are below, and `dir/.diskette` does not exist.

    ```
    SPRINT is reserved for sprint codes
    pick another key, such as DEV
    ```

- [x] **Step 2: Run them, watch them fail.**

  ```
  go test ./internal/config -run 'TestKeys|TestValidateRejectsBadKeys|TestInitRefusesSprint' -v
  ```

  Expect failures on the missing methods first; once `Keys` and `HasKey` exist as stubs returning nil and false, expect the assertions to fail.
- [x] **Step 3: Implement.** Add the field and the two methods. In `Validate`, after the `project.key` pattern check, refuse SPRINT for `project.key`, then for each entry of `project.keys` check the pattern, a repeat, SPRINT, and finally that `project.key` is listed; each message goes through `bad("project.keys", ...)` with the wording in Step 1. In `InitAt`, refuse SPRINT after the pattern check and before anything is written.
- [x] **Step 4: Run them, watch them pass,** then the whole package:

  ```
  go test ./internal/config
  ```

- [x] **Step 5: Commit.**

  ```
  git commit -m "feat: list several keys in a project's config"
  ```

### Task 2.2: Sequence file helper

**Kind:** core (the counters every new code comes from)
**Breaking cases:** a line with extra spaces such as two spaces between DEV and 176, which targets a parser that splits on one space; a file whose only counter belongs to a key other than the default, which targets a writer that writes a bare number whenever one counter is stored.

**Files:**

- Create: `internal/store/sequence.go`
- Test: `internal/store/store_test.go`

**Interfaces:**

- Consumes:

  ```go
  func Write(path string, data []byte, expectedHash string) (string, error)
  ```

- Produces:

  ```go
  // ReadSequence reads the counters in a .diskette/sequence file. A bare number is the counter of defaultKey, and a
  // "KEY N" line is the counter of KEY. A missing file reads as no counters. A line that is neither makes an error
  // naming the file and the line; the counters read from the other lines are returned with it.
  func ReadSequence(path, defaultKey string) (map[string]int, error)

  // WriteSequence writes the counters: a bare number while defaultKey is the only key with a counter, else one
  // "KEY N" line per key, the keys in order first and then any other key in alphabetical order.
  func WriteSequence(path, defaultKey string, order []string, counters map[string]int) error
  ```

- [x] **Step 1: Write the tests** in `internal/store/store_test.go`, one table test each:
  - `TestReadSequence`: the file text, the default key, the counters:

    ```
    "176\n"                  DEV -> {DEV: 176}
    "DEV 176\nABC 3\n"       DEV -> {DEV: 176, ABC: 3}
    "  DEV   176  \n\nABC 3" DEV -> {DEV: 176, ABC: 3}
    "176\n"                  ABC -> {ABC: 176}
    no file                  DEV -> {} and no error
    "DEV 176\nnonsense\n"    DEV -> {DEV: 176} and an error whose text holds the path and "nonsense"
    ```

  - `TestWriteSequence`: the default key, the order, the counters, the file text:

    ```
    DEV [DEV]       {DEV: 177}                  -> "177\n"
    DEV [DEV ABC]   {DEV: 176, ABC: 1}          -> "DEV 176\nABC 1\n"
    DEV [DEV ABC]   {ABC: 3}                    -> "ABC 3\n"
    DEV [DEV ABC]   {OLD: 9, ABC: 1, DEV: 176}  -> "DEV 176\nABC 1\nOLD 9\n"
    ```

- [x] **Step 2: Run them against stubs that return nil, watch them fail.**

  ```
  go test ./internal/store -run 'TestReadSequence|TestWriteSequence' -v
  ```

- [x] **Step 3: Implement** `internal/store/sequence.go`: read with `os.ReadFile`, treat `fs.ErrNotExist` as no counters, split each non-blank line with `strings.Fields`; one field is a bare number for `defaultKey`, two fields are a key and a number. Write with `Write(path, data, "")`.
- [x] **Step 4: Run them, watch them pass.**

  ```
  go test ./internal/store
  ```

- [x] **Step 5: Commit.**

  ```
  git commit -m "feat: read and write a counter per key in the sequence file"
  ```

### Task 2.3: Create, mint and renumber per key

**Kind:** core (code minting)
**Breaking cases:** a hand-written ABC-0003 with ABC's counter at 1, so the next two ABC creates give ABC-0002 and then ABC-0004, which targets a mint that checks codes in use under the wrong key; a refused create right after a good one, which must leave `.diskette/sequence` as the good one wrote it and targets a counter written before the key check.

**Files:**

- Modify: `internal/domain/create.go` (`NewTicket`, `Create`, `mint`, new `checkKey`)
- Modify: `internal/domain/renumber.go` (`renumber`, `freeCode`)
- Test: `internal/domain/domain_test.go`

**Interfaces:**

- Consumes:

  ```go
  func (c *Config) Keys() []string
  func (c *Config) HasKey(key string) bool
  func ReadSequence(path, defaultKey string) (map[string]int, error)
  func WriteSequence(path, defaultKey string, order []string, counters map[string]int) error
  ```

- Produces:

  ```go
  type NewTicket struct {
      Title, Type, Priority, Assignee, Due, Parent, Sprint, Column, Body, Key string
      Points                                                                  *int
      Labels                                                                  []string
  }

  func (s *Service) mint(key string) (string, error)
  func (s *Service) freeCode(key string) (string, error)
  func (s *Service) checkKey(key string) error
  ```

- [x] **Step 1: Write the tests** in `internal/domain/domain_test.go`. The `setup` helper makes a project with key ABC; a two-key test then sets the keys:

  ```go
  s.cfg.Project.Keys = []string{"ABC", "DEV"}
  ```

  - `TestCreateUnderEachKeyCountsApart`: with keys ABC and DEV, creates with key DEV, no key, and key DEV give DEV-0001, ABC-0001 and DEV-0002, and `.diskette/sequence` reads:

    ```
    ABC 1
    DEV 2
    ```

  - `TestCreateKeepsABareSequenceWithOneKey`: one create, and `.diskette/sequence` reads 1 and a newline.
  - `TestCreateRefusesAKeyThatIsNotTheProjects`: with one key, a create with key XYZ is refused through `wantRefusal` with the message and hint below, and `snapshot` before and after is the same; then with keys ABC and DEV, the second hint.

    ```
    XYZ is not a key of this project
    this project's key is ABC; list ABC and XYZ under project.keys in .diskette/config.yml
    this project's keys are ABC and DEV; add XYZ to project.keys in .diskette/config.yml
    ```

  - `TestMintSkipsCodesInUseUnderItsKey`: with keys ABC and DEV, a hand-written ABC-0003 (through `writeFile`), then two ABC creates give ABC-0001 and ABC-0002, a third gives ABC-0004.
  - `TestRenumberKeepsAProjectKey`: with keys ABC and DEV, two ticket files share DEV-0005 and DEV's counter is 5; the doctor fix through the service renumbers the later one to DEV-0006. Mirror `TestDoctorRenumbersTheLaterDuplicate`.
  - `TestRenumberGivesAForeignKeyTheDefault`: a hand-written XYZ-0001, renumbered through `Renumber`, takes an ABC code.
- [x] **Step 2: Run them, watch them fail.**

  ```
  go test ./internal/domain -run 'TestCreateUnderEachKey|TestCreateKeepsABare|TestCreateRefusesAKey|TestMintSkips|TestRenumberKeeps|TestRenumberGivesAForeign' -v
  ```

  Expect the codes and the refusal assertions to fail; a compile error on the missing `Key` field does not count, so add the field first.
- [x] **Step 3: Implement.** In `Create`, an empty key becomes the default key beside the other defaults, and `checkKey` joins the `first` list, so the refusal comes before the counter is read. `checkKey` returns a `fail.Validation` error with this message, and the one-key or the several-key hint, the keys joined with " and ":

  ```
  XYZ is not a key of this project
  this project's key is ABC; list ABC and XYZ under project.keys in .diskette/config.yml
  this project's keys are ABC and DEV; add XYZ to project.keys in .diskette/config.yml
  ```

  `mint` reads the counters with `ReadSequence`, passing the default key, and returns its error; it steps the key's counter until the index finds the code free, stores it, and writes the counters with `WriteSequence`, passing the default key and `Keys` as the order. In `renumber`, the old code's key is the text before its first hyphen (`strings.Cut`); the default key takes its place when `HasKey` rejects it, and `freeCode` passes it to `mint`.
- [x] **Step 4: Run them, watch them pass,** then the package:

  ```
  go test ./internal/domain
  ```

- [x] **Step 5: Commit.**

  ```
  git commit -m "feat: create and renumber tickets under any of the project's keys"
  ```

### Task 2.4: Check and fix per key

**Kind:** core (health checks and repairs)
**Breaking cases:** a keyed file where only the second key's counter is low, which targets a check that reads the default key's counter alone; two low keys fixed in one `doctor --fix`, which targets a raise that writes one key and drops the other.

**Files:**

- Modify: `internal/health/health.go` (`sequence`)
- Modify: `internal/health/fix.go` (`raise`)
- Test: `internal/health/health_test.go`

**Interfaces:**

- Consumes:

  ```go
  func (c *Config) Keys() []string
  func ReadSequence(path, defaultKey string) (map[string]int, error)
  func WriteSequence(path, defaultKey string, order []string, counters map[string]int) error
  func highest(key string, codes []string) (int, string)
  ```

- Produces: `sequence` reports one problem per low key; `raise(cfg, code)` sets the counter of the code's key.

- [x] **Step 1: Write the test** `TestSequenceIsCheckedAndRaisedPerKey`, mirroring `TestFixMergesASplitRaisesTheSequenceAndRepairsALink`: a config with keys ABC and DEV, tickets ABC-0002, ABC-0009 and DEV-0012, and `.diskette/sequence` reading:

  ```
  ABC 2
  DEV 3
  ```

  The check reports two `sequence` problems with these messages:

  ```
  .diskette/sequence has ABC at 2, below ABC-0009
  .diskette/sequence has DEV at 3, below DEV-0012
  ```

  After `Fix`, the messages include "raised ABC to 9" and "raised DEV to 12", the file reads "ABC 9" and "DEV 12" on two lines, and a second check finds no `sequence` problem.
- [x] **Step 2: Run it, watch it fail.**

  ```
  go test ./internal/health -run TestSequenceIsCheckedAndRaisedPerKey -v
  ```

- [x] **Step 3: Implement.** `sequence` reads the counters with `ReadSequence`, ignoring its error as today's `strconv.Atoi` error is ignored, takes `s.codes()` once, and for each key in `Keys()` compares `highest(key, codes)` with the key's counter. With one key the message stays as today; with several it names the key:

  ```
  .diskette/sequence is 170, below DEV-0176
  .diskette/sequence has ABC at 3, below ABC-0012
  ```

  `raise` takes the key as the text before the last hyphen of the code, reads the counters, sets that key, and writes them with `WriteSequence`, passing the default key and `Keys` as the order; its message stays "raised to N" with one key and reads "raised ABC to N" with several.
- [x] **Step 4: Run it, watch it pass,** with the existing one-key tests unchanged:

  ```
  go test ./internal/health ./internal/domain
  ```

- [x] **Step 5: Commit.**

  ```
  git commit -m "feat: check and raise each key's counter"
  ```

### Task 2.5: Import under any project key

**Kind:** core (import rules)
**Breaking cases:** a tracker `_sequence` of 7 with ABC-0002 as the highest code, which must give ABC a counter of 7 and targets ignoring `_sequence`; the default key's counter of 0 kept as a DEV line, which targets a write that drops keys it did not change.

**Files:**

- Modify: `internal/importer/importer.go` (`Run`, `plan.sequence`)
- Test: `internal/importer/importer_test.go`

**Interfaces:**

- Consumes:

  ```go
  func (c *Config) Keys() []string
  func (c *Config) HasKey(key string) bool
  func ReadSequence(path, defaultKey string) (map[string]int, error)
  func WriteSequence(path, defaultKey string, order []string, counters map[string]int) error
  ```

- Produces: `Run` accepts a tracker prefix that `HasKey` accepts; `plan.sequence` raises that key's counter.

- [x] **Step 1: Write the tests,** with the `tree` helper.
  - `TestImportAcceptsAnyProjectKey`: a project made with `config.Init` and key DEV, its config given keys DEV and ABC, a tracker under `docs/dev/` with `backlog/ABC-0001-first.md` and `todo/ABC-0002-second.md` (frontmatter title only) and `docs/dev/_sequence` reading 7. `Run(dir)` succeeds, both tickets are listed under their ABC codes, and `.diskette/sequence` reads "DEV 0" and "ABC 7" on two lines.
  - `TestImportRefusesAPrefixOutsideTheKeys`, mirroring `TestImportRefusesBeforeWritingAnything`: the same tracker in a project with keys DEV and XYZ is refused with the message below, and the tracker files have not moved.

    ```
    the project keys are DEV and XYZ but the tracker codes start with ABC
    ```

- [x] **Step 2: Run them, watch them fail.**

  ```
  go test ./internal/importer -run 'TestImportAcceptsAnyProjectKey|TestImportRefusesAPrefixOutsideTheKeys' -v
  ```

- [x] **Step 3: Implement.** In `Run`, the equality check with the default key becomes a `HasKey` check of the tracker's prefix; with one key the message stays as today, and with several it names the keys, joined with " and ":

  ```
  the project key is DEV but the tracker codes start with XYZ
  the project keys are DEV and XYZ but the tracker codes start with ABC
  ```

  `plan.sequence` keeps its maximum of the tracker codes and `_sequence`, adds the key's current counter from `ReadSequence`, and writes the counters with `WriteSequence`, passing the default key and `Keys` as the order.
- [x] **Step 4: Run them, watch them pass.**

  ```
  go test ./internal/importer
  ```

- [x] **Step 5: Commit.**

  ```
  git commit -m "feat: import a tracker under any of the project's keys"
  ```

### Task 2.6: CLI, MCP, API and meta

**Kind:** peripheral (wiring to `Create`, whose rules Task 2.3 tests)
**Breaking cases:** a POST with an empty key, which must create under the default key and targets passing the empty string on as a key; an MCP create with no key, which must give the default key's code.

**Files:**

- Modify: `internal/cli/new.go`, `internal/cli/init.go`
- Modify: `internal/mcpserver/tools.go`, `internal/mcpserver/server.go`
- Modify: `internal/httpserver/writes.go`, `internal/httpserver/api.go`, `internal/api/api.go`
- Test: `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`, `internal/httpserver/api_test.go`

**Interfaces:**

- Consumes:

  ```go
  type NewTicket struct { Title, Type, Priority, Assignee, Due, Parent, Sprint, Column, Body, Key string; Points *int; Labels []string }
  func (c *Config) Keys() []string
  ```

- Produces:

  ```go
  // internal/mcpserver/tools.go, in createInput
  Key string `json:"key,omitempty" jsonschema:"the key the code starts with, one of the project's keys; the default key when left out"`
  // internal/httpserver/writes.go, in createRequest
  Key string `json:"key"`
  // internal/api/api.go, in Meta, after Key
  Keys []string `json:"keys"`
  ```

- [x] **Step 1: Wire the CLI.** `diskette new` gains the flag, and `diskette init`'s `--key` help changes:

  ```go
  f.StringVar(&in.Key, "key", "", "the key the code starts with, one of project.keys in .diskette/config.yml (default project.key)")
  c.Flags().StringVar(&key, "key", "", "the default key that new codes start with, such as DEV; list more under project.keys in .diskette/config.yml")
  ```

- [x] **Step 2: Wire MCP.** `createInput` gains `Key`, `ticketCreate` passes it to `Create`, and the `ticket_create` description in `internal/mcpserver/server.go` reads:

  ```
  Create a ticket under the default key, or the one key names, in the first column, or the one column names, with you as its reporter.
  ```

- [x] **Step 3: Wire the API.** `createRequest` gains `Key`, `create` passes it to `Create`, and the meta handler fills `Keys` from the config's `Keys`.
- [x] **Step 4: Write the tests.**
  - In `internal/mcpserver/server_test.go`, beside the `ticket_create` call: with keys set on the test project, a create with key set to the second key returns that key's code, one with no key returns the default key's code, and one with key XYZ is an error whose text holds "XYZ is not a key of this project".
  - In `internal/httpserver/writes_test.go`: a POST to the tickets route with key set to the second key answers 201 with that key's code; with an empty key, the default key's code; with key XYZ, 422 with code validation and the message "XYZ is not a key of this project" (`status` in `internal/httpserver/server.go` maps a validation error to 422).
  - In `internal/httpserver/api_test.go`, `TestMetaListsTheKeys`: the meta route answers with key and keys, the keys in their listed order, and keys holds the one key for a project without `project.keys`.
- [x] **Step 5: Run them, watch them pass, then everything.**

  ```
  go test ./internal/mcpserver ./internal/httpserver
  go vet ./...
  go test ./...
  ```

  Covered by: the tests in Step 4 and the Manual below.
- [x] **Step 6: Commit.**

  ```
  git commit -m "feat: take a ticket's key from the CLI, MCP and the API"
  ```

### Testing

- [x] **Unit** · `internal/config/config_test.go` (keys, refusals, SPRINT), `internal/store/store_test.go` (both formats), `internal/domain/domain_test.go` (create, mint, renumber per key), `internal/health/health_test.go` (check and fix per key), `internal/importer/importer_test.go` (import under a second key and the refusal).
- [x] **Feature** · `internal/mcpserver/server_test.go` and `internal/httpserver/writes_test.go` (create with a key, no key and an unknown key), `internal/httpserver/api_test.go` (meta keys); then `go vet ./...`, the gofmt check and `go test ./...` all clean.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5, VP-6 and VP-7, each ticked only when its Verified when holds (the `verification` skill).
  - Ran 2026-11-20: gofmt clean, go vet clean, `go test -count=1 ./...` 14 of 14 packages ok; the Manual driven end to end, all 21 steps as written, with step 8's exit code corrected to 2.
  - AC-1, AC-2: pass (VP-1); AC-3: pass (VP-1, by `TestValidateRejectsBadKeys`); AC-4, AC-5: pass (VP-1)
  - AC-6, AC-7, AC-11, AC-12, AC-29: pass (VP-2, VP-3)
  - AC-8, AC-9, AC-10: pass (VP-3; MCP by `TestTicketCreateTakesAKeyOfTheProject`)
  - AC-13, AC-14, AC-15: pass (VP-4)
  - AC-16, AC-17: pass (VP-5)
  - AC-31 (added in review): pass (VP-5), re-run after the review fixes: a sequence file with git conflict markers is reported by `diskette check`, refused by `diskette new`, and rewritten by `diskette doctor --fix`, after which `diskette new` gives the next code; AC-14 and AC-15 as amended re-run the same day (a DEV create in a project listing DEV and ABC writes the keyed form). Suites after the fixes: Go 14 of 14 ok, web lint exit 0, lint:rules 247 pass, vitest 1612 of 1612.
  - AC-18, AC-19: pass (VP-6)
  - AC-20, AC-21, AC-30: pass (VP-7)

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7)*

1. Build the binary and make a one-key scratch project:

   ```
   cd /storage/development/lioneil/diskette
   go build -o /tmp/diskette ./cmd/diskette
   rm -rf /tmp/keys-scratch
   mkdir /tmp/keys-scratch
   cd /tmp/keys-scratch
   git init -q
   /tmp/diskette init --key DEV --name Keys
   /tmp/diskette new "First"
   cat .diskette/sequence
   ```

2. Expect DEV-0001 and a sequence of 1.
3. Serve it in a second terminal, and stop it with Ctrl+C after the next step:

   ```
   cd /tmp/keys-scratch
   /tmp/diskette serve --port 7799
   ```

4. In the first terminal, read the meta and expect key DEV and keys holding DEV alone:

   ```
   curl -s http://127.0.0.1:7799/api/v1/meta
   ```

5. Add the key ABC, file under both keys, and read the counters:

   ```
   sed -i 's/^  key: DEV$/  key: DEV\n  keys: [DEV, ABC]/' .diskette/config.yml
   /tmp/diskette new "Second" --key ABC
   /tmp/diskette new "Third"
   cat .diskette/sequence
   ```

6. Expect ABC-0001, then DEV-0002, and the sequence:

   ```
   DEV 2
   ABC 1
   ```

7. Try a key that is not the project's:

   ```
   /tmp/diskette new "Typo" --key XYZ
   ```

8. Expect exit code 2 (a validation error), this output, the sequence unchanged, and three tickets when you list them:

   ```
   error: XYZ is not a key of this project
   hint: this project's keys are DEV and ABC; add XYZ to project.keys in .diskette/config.yml
   ```

9. Hand-write ABC-0012 and check:

   ```
   mkdir -p docs/dev/backlog/ABC-0012
   printf -- '---\ntitle: Hand written\n---\n' > docs/dev/backlog/ABC-0012/ABC-0012-ticket-hand-written.md
   /tmp/diskette check
   ```

10. Expect a `sequence` problem reading ".diskette/sequence has ABC at 1, below ABC-0012" and exit code 1.
11. Fix it and read the counters:

    ```
    /tmp/diskette doctor --fix
    cat .diskette/sequence
    /tmp/diskette check
    ```

12. Expect "raised ABC to 12", the sequence "DEV 2" and "ABC 12" on two lines, and "no problems" from the second check.
13. Make a duplicate ABC-0012 and a foreign XYZ-0001, and fix and renumber them:

    ```
    mkdir -p docs/dev/todo/ABC-0012
    printf -- '---\ntitle: Another\n---\n' > docs/dev/todo/ABC-0012/ABC-0012-ticket-another.md
    /tmp/diskette doctor --fix
    mkdir -p docs/dev/backlog/XYZ-0001
    printf -- '---\ntitle: Foreign\n---\n' > docs/dev/backlog/XYZ-0001/XYZ-0001-ticket-foreign.md
    /tmp/diskette renumber XYZ-0001
    ```

14. Expect the duplicate renumbered to ABC-0013, and XYZ-0001 renumbered to DEV-0003.
15. Serve again in the second terminal, so the server reads the new keys:

    ```
    /tmp/diskette serve --port 7799
    ```

    In the first terminal, read the meta and create through the API:

    ```
    curl -s http://127.0.0.1:7799/api/v1/meta
    curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"From the API","key":"ABC"}' http://127.0.0.1:7799/api/v1/tickets
    curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"No key"}' http://127.0.0.1:7799/api/v1/tickets
    curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Typo","key":"XYZ"}' http://127.0.0.1:7799/api/v1/tickets
    ```

16. Expect keys DEV and ABC in that order with key DEV, then ABC-0014, then DEV-0004, then a validation error with the message "XYZ is not a key of this project". Stop the server with Ctrl+C.
17. Try SPRINT as a key, then put the config back:

    ```
    sed -i 's/keys: \[DEV, ABC\]/keys: [DEV, SPRINT]/' .diskette/config.yml
    /tmp/diskette list
    sed -i 's/keys: \[DEV, SPRINT\]/keys: [DEV, ABC]/' .diskette/config.yml
    rm -rf /tmp/keys-sprint
    mkdir /tmp/keys-sprint
    cd /tmp/keys-sprint
    /tmp/diskette init --key SPRINT
    ls -A
    ```

18. Expect "config.yml project.keys: SPRINT is reserved for sprint codes" from the list, "SPRINT is reserved for sprint codes" from init, and an empty folder.
19. Import an ABC tracker into an empty two-key project, and into a project whose keys leave ABC out:

    ```
    rm -rf /tmp/keys-import /tmp/keys-refuse
    for d in /tmp/keys-import /tmp/keys-refuse; do mkdir -p $d/docs/dev/backlog; printf -- '---\ntitle: First\n---\n' > $d/docs/dev/backlog/ABC-0001-first.md; printf '7\n' > $d/docs/dev/_sequence; done
    cd /tmp/keys-import
    /tmp/diskette init --key DEV
    sed -i 's/^  key: DEV$/  key: DEV\n  keys: [DEV, ABC]/' .diskette/config.yml
    /tmp/diskette import
    /tmp/diskette list --all
    cat .diskette/sequence
    cd /tmp/keys-refuse
    /tmp/diskette init --key DEV
    sed -i 's/^  key: DEV$/  key: DEV\n  keys: [DEV, XYZ]/' .diskette/config.yml
    /tmp/diskette import
    ```

20. Expect ABC-0001 listed and the sequence "DEV 0" and "ABC 7" in the first project, and in the second the refusal "the project keys are DEV and XYZ but the tracker codes start with ABC".
21. Cleanup:

    ```
    rm -rf /tmp/keys-sprint /tmp/keys-import /tmp/keys-refuse
    ```

    Keep the scratch project and the binary for Phase 3.

## Phase 3: Key field and Settings line on the board

The New ticket modal picks the key and the Settings modal lists the keys. Starts after the user approves the Phase 1 mockup. Approved 2026-11-20 with no changes: Epic and Key share the last row when the project has more than one key, Key reads the default key, and the Settings Project line reads "Diskette, keys DEV (default) and ABC".

### Task 3.1: Key field in the New ticket modal

**Kind:** peripheral (UI wiring; the create rules are tested in Go)
**Breaking cases:** pick ABC, close the modal, open it again, and expect DEV, which targets a key kept between opens; a project with one key, where the modal shows no Key field and sends no key, which targets rows built from the keys without the count check.

**Files:**

- Modify: `web/src/api/meta.js` (the `Meta` typedef)
- Modify: `web/src/composables/useNewTicketModal.js`
- Modify: `web/src/components/board/NewTicketModal.vue`
- Test: `web/tests/useNewTicketModal.test.js`

**Interfaces:**

- Consumes: `meta.key` (a string, the default key) and `meta.keys` (an array of strings, in the listed order) from the meta route; the create route takes `key`. `SelectField` takes `id`, `label`, `name`, `items`, `value` and `disabled`, and emits `pick` and `step` with the new key.
- Produces: `useNewTicketModal` also returns `hasKeys`, a computed boolean that is true with more than one key; `form.key` is a string; `menus.key` is a list of items, each with a key, a label and a checked flag.

- [x] **Step 1: Update the typedef** in `web/src/api/meta.js`:

  ```js
   * @property {string} key - The default key, which a new ticket's code starts with unless another is picked.
   * @property {string[]} keys - The project's keys, in the order config.yml lists them, the default among them.
  ```

- [x] **Step 2: Write the tests** in `web/tests/useNewTicketModal.test.js`. The `useMeta` mock becomes a shared ref the tests set (through `vi.hoisted`); the existing tests keep `null`.
  - "starts the Key field at the default key on every open": meta with key DEV and keys DEV, ABC; `open` for the todo lane gives a `form.key` of DEV; after `pick` sets ABC, `close`, and `open` again, `form.key` is DEV.
  - "lists every key in the Key menu": the labels of `menus.key` are DEV and ABC, and DEV is checked.
  - "files the ticket under the picked key": pick ABC, submit, and the fields passed to `create` hold key ABC.
  - "sends no key with one key": meta with keys DEV alone; `hasKeys` is false, and the fields passed to `create` have no key.
- [x] **Step 3: Implement the composable.** `blank` gains an empty `key`; `open` sets the form to the blank one, then the key from `meta.key`, then the preset; `hasKeys` is a computed on the length of `meta.keys`; `menus.key` maps `meta.keys` to items with the chosen key checked; `submit` adds `key` to the fields when `hasKeys` is true. Update the `@returns` JSDoc for `form`, `menus` and `hasKeys`.
- [x] **Step 4: Implement the modal.** In `NewTicketModal.vue`, `rows` becomes a computed whose last row is Epic, followed by an entry with the field key and the label Key when `hasKeys` is true; the template stays as it is, since it renders each row's `SelectField` from `field` and `label`. The comment above `rows` adds that Key joins Epic when the project has more than one key.
- [x] **Step 5: Run the tests and lint.**

  ```
  cd web
  npx vitest run tests/useNewTicketModal.test.js
  npm run lint
  ```

- [x] **Step 6: Check it in a real browser.** Build the board and serve a two-key project in a second terminal:

  ```
  cd /storage/development/lioneil/diskette
  make build
  rm -rf /tmp/keys-check
  mkdir /tmp/keys-check
  cd /tmp/keys-check
  git init -q
  /storage/development/lioneil/diskette/diskette init --key DEV
  sed -i 's/^  key: DEV$/  key: DEV\n  keys: [DEV, ABC]/' .diskette/config.yml
  /storage/development/lioneil/diskette/diskette serve --port 7799
  ```

  Open http://127.0.0.1:7799/board, press C, and check the Key field's hover, focus ring and open menu, in the light and the dark theme, and at 390 px. Stop the server with Ctrl+C and remove `/tmp/keys-check`.
- [x] **Step 7: Commit.**

  ```
  git commit -m "feat: pick the key in the New ticket modal"
  ```

### Task 3.2: Settings lists the keys

**Kind:** peripheral (a read-only line)
**Breaking cases:** a meta with no keys field, as the existing tests mount it, which must still read "key A" and targets code that assumes keys is present; three keys, which read "keys DEV (default), ABC, and XYZ".

**Files:**

- Modify: `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `listed` from `useFormat`, which gives "key DEV" for one item and "keys DEV (default) and ABC" for two; `meta.key` and `meta.keys`.
- Produces: the This board line "Diskette, keys DEV (default) and ABC" with several keys, and "Diskette, key DEV" with one.

- [x] **Step 1: Write the tests** in `web/tests/SettingsModal.test.js`: mounted with name A, key DEV and keys DEV, ABC, the section's text holds "A, keys DEV (default) and ABC"; with keys DEV alone it holds "A, key DEV"; the existing mounts with no keys still read "A, key A".
- [x] **Step 2: Implement.** A computed in `SettingsModal.vue` takes `meta.keys` when it has items, else `meta.key` alone; with more than one, the default gets " (default)" after it; the line reads the name, a comma, and the names passed to `listed` with the noun key.
- [x] **Step 3: Run the tests and lint.**

  ```
  cd web
  npx vitest run tests/SettingsModal.test.js
  npm run lint
  ```

- [x] **Step 4: Commit.**

  ```
  git commit -m "feat: list the project's keys in Settings"
  ```

### Testing

- [x] **Unit** · `web/tests/useNewTicketModal.test.js` (default key on each open, the key menu, the key sent with several keys and not with one) and `web/tests/SettingsModal.test.js` (the keys line with several, one and no keys); `npm test` and `npm run lint` clean.
- [x] **Feature** · N/A: the board has no end-to-end suite; the Manual drives it in a browser.
- [x] **Verification** · Spec VP-8, VP-9 and VP-10, each ticked only when its Verified when holds (the `verification` skill).
  - Ran 2026-11-20: web lint exit 0, lint:rules 247 pass, vitest 1608 of 1608; Go 14 of 14 packages. A fresh agent drove the Manual in Chrome; every step passed once the shortcut read C (New ticket) in place of N (Plan a sprint), now corrected. The window could not be resized, so 1440 px and 390 px were driven in a same-origin iframe of that width.
  - AC-22, AC-23, AC-24, AC-25, AC-26: pass (VP-8)
  - AC-27: pass (VP-9)
  - AC-28: pass (VP-10)

##### Manual *(covers VP-8, VP-9, VP-10)*

1. Build the board into the binary, and serve the scratch project from Phase 2 in a second terminal:

   ```
   cd /storage/development/lioneil/diskette
   make build
   cp diskette /tmp/diskette
   cd /tmp/keys-scratch
   /tmp/diskette serve --port 7799
   ```

2. Open http://127.0.0.1:7799/board at 1440 px wide.
3. Press C. Expect the New ticket modal with Epic and Key on the last row, Key reading DEV.
4. Press Tab from Title until Key has focus; expect Key to be the last field before the buttons, with a visible focus ring.
5. Press Down. Expect Key to read ABC with the menu closed. Press Up and expect DEV.
6. Press Alt+Down. Expect the menu open with DEV and ABC, DEV checked. Hover ABC and expect the hover color; press Escape and expect the menu closed with focus on Key.
7. Pick ABC, type the title "Browser ticket", and press Create. Expect the drawer to open on ABC-0015.
8. Press C again. Expect Key to read DEV. Press Escape.
9. Switch to the dark theme in Settings and repeat steps 3 and 6; expect the same layout in dark colors.
10. Narrow the window to 390 px and press C. Expect every field in one column, Key under Epic, and no sideways page scroll; open the Key menu and expect it inside the window.
11. Open Settings. Expect This board to read "Keys, keys DEV (default) and ABC".
12. In the first terminal, file a ticket under ABC:

    ```
    cd /tmp/keys-scratch
    /tmp/diskette new "Live" --key ABC
    ```

13. Expect the ABC-0016 card in the Backlog lane within a few seconds, with no reload.
14. Stop the server with Ctrl+C, then make and serve a one-key project:

    ```
    rm -rf /tmp/keys-one
    mkdir /tmp/keys-one
    cd /tmp/keys-one
    git init -q
    /tmp/diskette init --key DEV --name One
    /tmp/diskette serve --port 7799
    ```

15. Reload http://127.0.0.1:7799/board, press C, and expect the modal as today: Epic alone on the last row and no Key field. Open Settings and expect "One, key DEV".
16. Cleanup: stop the server with Ctrl+C, then:

    ```
    rm -rf /tmp/keys-scratch /tmp/keys-one /tmp/diskette
    ```

## User Testing Guide

*Rehearsal: a subagent drives this guide once before the ticket moves to review, and records the result on this line.*
*Needs you: nothing beyond a browser.*

### Setup

1. Build the binary with the board in it (the agent ran this once already; run it again for a clean copy):

   ```
   cd /storage/development/lioneil/diskette
   make build
   cp diskette /tmp/diskette
   ```

2. Make a project with one ticket:

   ```
   rm -rf /tmp/keys-guide
   mkdir /tmp/keys-guide
   cd /tmp/keys-guide
   git init -q
   /tmp/diskette init --key DEV --name Guide
   /tmp/diskette new "First"
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8, VP-9, VP-10)*

1. List a second key (US-1), and expect the list to load with DEV-0001 in it:

   ```
   sed -i 's/^  key: DEV$/  key: DEV\n  keys: [DEV, ABC]/' .diskette/config.yml
   /tmp/diskette list
   ```

2. File under each key from the CLI (US-2), and read the counters:

   ```
   /tmp/diskette new "Billing export" --key ABC
   /tmp/diskette new "Cache the config"
   cat .diskette/sequence
   ```

3. Expect ABC-0001 and DEV-0002, and the sequence "DEV 2" and "ABC 1" on two lines.
4. Serve the board in a second terminal, and leave it running:

   ```
   cd /tmp/keys-guide
   /tmp/diskette serve --port 7799
   ```

5. File through the API as an agent would (US-3), in the first terminal:

   ```
   curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Agent filed","key":"ABC"}' http://127.0.0.1:7799/api/v1/tickets
   curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Agent filed, no key","key":""}' http://127.0.0.1:7799/api/v1/tickets
   ```

6. Expect two JSON tickets, with the codes ABC-0002 and DEV-0003.
7. Open http://127.0.0.1:7799/board and press C (US-4). Expect Epic and Key on the last row, Key reading DEV.
8. With Key focused, press Down and expect ABC with the menu closed; type the title "Picked on the board" and press Create. Expect the drawer to open on ABC-0003.
9. Press C again and expect Key back at DEV; press Escape.
10. Narrow the window to 390 px and press C. Expect one column of fields with Key under Epic, and no sideways scroll. Press Escape and widen the window again.
11. Mistype a key in the first terminal (US-5):

    ```
    /tmp/diskette new "Typo" --key ABD
    ```

12. Expect this refusal, and the sequence file unchanged:

    ```
    error: ABD is not a key of this project
    hint: this project's keys are DEV and ABC; add ABD to project.keys in .diskette/config.yml
    ```

13. Import a tracker of ABC tickets into a new two-key project (US-6):

    ```
    rm -rf /tmp/keys-import
    mkdir -p /tmp/keys-import/docs/dev/backlog
    cd /tmp/keys-import
    printf -- '---\ntitle: Brought over\n---\n' > docs/dev/backlog/ABC-0041-brought-over.md
    /tmp/diskette init --key DEV
    sed -i 's/^  key: DEV$/  key: DEV\n  keys: [DEV, ABC]/' .diskette/config.yml
    /tmp/diskette import
    /tmp/diskette list
    cat .diskette/sequence
    ```

14. Expect ABC-0041 listed under its code, and the sequence "DEV 0" and "ABC 41" on two lines.
15. Back in the guide project, hand-write ABC-0037, then check and fix (US-7):

    ```
    cd /tmp/keys-guide
    mkdir -p docs/dev/backlog/ABC-0037
    printf -- '---\ntitle: Brought over\n---\n' > docs/dev/backlog/ABC-0037/ABC-0037-ticket-brought-over.md
    /tmp/diskette check
    /tmp/diskette doctor --fix
    /tmp/diskette new "After the fix" --key ABC
    ```

16. Expect the check to report ".diskette/sequence has ABC at 3, below ABC-0037", the fix to say "raised ABC to 37", and the new ticket to be ABC-0038.
17. Open Settings on the board (US-8). Expect This board to read "Guide, keys DEV (default) and ABC".
18. Type ABC- in the board's search (US-9). Expect only the ABC cards.
19. Clear the search. In the first terminal, file one more:

    ```
    /tmp/diskette new "Seen live" --key ABC
    ```

20. Expect the ABC-0039 card on the board within a few seconds, with no reload.
21. Stop the server with Ctrl+C, then serve a project with one key in the second terminal:

    ```
    rm -rf /tmp/keys-one
    mkdir /tmp/keys-one
    cd /tmp/keys-one
    git init -q
    /tmp/diskette init --key DEV --name One
    /tmp/diskette serve --port 7799
    ```

22. Reload http://127.0.0.1:7799/board and press C. Expect the modal as it was before this change: Epic alone on the last row and no Key field. Open Settings and expect "One, key DEV".

### Cleanup

1. Stop the server with Ctrl+C in the second terminal, then:

   ```
   rm -rf /tmp/keys-guide /tmp/keys-import /tmp/keys-one /tmp/diskette
   ```
