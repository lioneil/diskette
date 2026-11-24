# Let a project turn sprints off

**Goal:** a project-wide sprints setting, `sprints: false` in `.diskette/config.yml`, changed from a "Use sprints" switch in Settings, `diskette sprint on|off`, the MCP tool `settings_update` and `PATCH /api/v1/settings`, and reported by the meta.

**Architecture:** `internal/config` reads the top-level `sprints` key and changes it with a text edit of that one value, so the rest of the file stays byte for byte as written. `domain.Service` exposes `Settings` (read from the file on every call) and `SetSettings` (under the repo lock), which the meta, the new route, the CLI and the MCP tool call. The web board reads `meta.sprints` and changes it through `useSprintsSetting`, which updates the meta at once and puts it back on a refusal.

**Tech stack:** Go with go.yaml.in/yaml/v3 v3.0.6, cobra, the go-sdk MCP server, testscript txtar tests; Vue 3 with Vitest and happy-dom.

## Global constraints

- Conventional Commits subject only, no trailers and no attribution of any kind. No ticket code, phase, task or AC label in source, tests, comments or commit messages that touch source.
- The write changes only the `sprints` value, or appends one `sprints:` line; every other byte of `config.yml` stays as it was. Re-encoding the YAML tree is ruled out: yaml.v3 v3.0.6 re-indents lists and respaces comments.
- `config.yml` with no `sprints` key means sprints on. `diskette init` writes no key.
- Turning sprints off leaves every sprint and ticket file unwritten, and every sprint command keeps working.
- Exact copy: section "Project", its text "Kept in `.diskette/config.yml` with the project.", card "Sprints", switch "Use sprints", hint "View and manage the sprints for the tickets.", toasts "Sprints turned off" and "Sprints turned on"; CLI lines `sprints are off` and `sprints are on`; load error `config.yml sprints: must be true or false`.
- No new CSS class, lint suppression or rule exception. A new `Flex` or `Grid` replacing markup with no gap passes `gap="none"`.
- Servers run in the foreground and are stopped before an agent finishes.
- UI changes are checked in a real browser at hover, focus, the dark theme and 390 px before hand-off.

## Code grounding

- Modify: `internal/config/config.go`: `Config` gains `Sprints *bool` and `UsesSprints`; `Load` reads the key; new `sprintsValue`, `ReadSprints` and `SetSprints`.
  - Reuse: `Load` already unmarshals `config.yml` into `keys map[string]yaml.Node` to refuse a `team` key; the `sprints` node comes from the same map. `store.Write` (`internal/store/file.go`, `Write`) writes through a temp file and a rename, as `WriteLocal` and `AddMember` use it. `AddMember`'s node-tree re-encode is the rejected alternative (Global constraints).
  - Tests: extends `internal/config/config_test.go`; core.
  - Layers: config only; the domain calls it.
- Modify: `internal/api/api.go`: `Meta` gains `Sprints bool` (`json:"sprints"`); new `Settings{Sprints bool}` (`json:"sprints"`).
  - Reuse: the shapes beside it (`Meta`, `Member`) that the CLI, MCP and HTTP all return.
  - Layers: shared JSON shapes.
- Create: `internal/domain/settings.go`: `SettingsEdit`, `Service.Settings`, `Service.SetSettings`.
  - Reuse: `Service.AddMember` (`internal/domain/team.go`) is the closest config write; it runs under `mutate`, which also refreshes the index and refuses while the active sprint file cannot be loaded (`checkActiveWritable`), neither of which a config change needs, so `SetSettings` takes `lock.Acquire(s.cfg.StateDir())` directly, as `mutate` does in `internal/domain/service.go`.
  - Tests: extends `internal/domain/domain_test.go` (its `setup` helper); core.
  - Layers: domain; the HTTP, CLI and MCP layers call it.
- Modify: `internal/httpserver/api.go`: `meta` fills `Sprints` from `s.svc.Settings()`.
  - Tests: extends `internal/httpserver/api_test.go` (its `openKeys`, `get` and `decode` helpers); core.
- Modify: `internal/httpserver/writes.go`: new `settingsRequest` and `Server.settings` handler.
  - Reuse: `decodeBody` (400 for bad JSON, unknown fields and a missing body) and `Server.write` (lock, refresh, error envelope), as `newSprint` uses them.
  - Tests: extends `internal/httpserver/writes_test.go`; core.
- Modify: `internal/httpserver/server.go`: `New` registers `PATCH /api/v1/settings`. The `writing(r) && !s.canWrite(r)` guard in `ServeHTTP` already refuses it from another device.
- Modify: `internal/cli/sprint.go`: `sprintCmd` adds `on` and `off`, and its `args` usage line names them.
  - Reuse: `a.with` (open the project, run, close) and `a.printJSON`, as `sprintStartCmd` uses them; lowercase confirmations as `started SPRINT-0001, 8 points committed`.
  - Tests: extends `cmd/diskette/testdata/sprints.txtar`; peripheral (thin wiring over `SetSettings`).
  - Layers: CLI.
- Modify: `internal/mcpserver/server.go` and `internal/mcpserver/tools.go`: tool `settings_update`, input `settingsInput`, handler `settingsUpdate`.
  - Reuse: `h.call`, as `sprintStart` uses it; the optional-field style of `sprintEditInput`.
  - Tests: extends `internal/mcpserver/server_test.go`, including the tool-name list in its tools test; peripheral.
  - Layers: MCP.
- Modify: `README.md`: a `## Configuration` section.
- Create: `web/src/api/settings.js`: `updateSettings(fields)` and the `Settings` typedef.
  - Reuse: `send` in `web/src/api/client.js`, as `createSprint` in `web/src/api/sprints.js` uses it.
  - Events and docs: JSDoc with `@param`, `@returns` and `@throws`, as `web/src/api/sprints.js` writes them.
- Modify: `web/src/api/meta.js`: the `Meta` typedef gains `sprints`.
- Create: `web/src/composables/useSprintsSetting.js`: `isUsingSprints` and `setUsingSprints`.
  - Reuse: `useMeta` (`meta`, module-level); `useToast().toast(message, 'warning')` for a refusal, as `useSprintWrites`'s `refused` does. The toast is announced by `Toaster.vue`'s `role="status"` live region, so no `useAnnounce` call.
  - Composable state: the save queue is module-level, shared by every caller, like `useMeta`'s `pending`. No watcher, so no effect scope.
  - Events and docs: `@returns` on the composable and `@param`/`@returns` on `setUsingSprints`.
  - Tests: new `web/tests/useSprintsSetting.test.js`, mocking `@/api/settings.js` as `web/tests/useSprintWrites.test.js` mocks `@/api/sprints.js`; core (the revert and ordering rules).
- Modify: `web/src/components/settings/SettingsModal.vue`: the Project section between Board and This board.
  - Props: `Switch` takes `makeControlProps`'s `label`, `hint` and `disabled`; nothing new.
  - Reuse: `SettingsSection` (title, `text` slot), `SettingsCard` (title), `Switch` with `v-model`-style binding, as the Epics card binds `isShowingEpics`.
  - Tier and composition: the page-level modal; containers `SettingsSection` and `SettingsCard`, control `Switch`; no native element.
  - Classes: none new; the path uses the existing `settings-modal-code` (already defined in this file).
  - Icons: none.
  - Storage: none; the setting is the project's, stored by the server.
  - Shared defaults: none changed.
  - Tests: extends `web/tests/SettingsModal.test.js`; peripheral.
  - Layers: web.
- Create (gitignored): `docs/dev/in-progress/DEV-0185/progress/mockup/index.html`: the static mockup.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-7, AC-18, AC-19, AC-20, AC-27, AC-28 | VP-2, VP-5 | Task 1 mockup; Task 3 `internal/httpserver/api_test.go`; Task 7 `web/tests/SettingsModal.test.js` |
| US-2 | AC-8, AC-17, AC-21, AC-22, AC-26, AC-29 | VP-2, VP-4, VP-5 | Task 3 `writes_test.go`, `domain_test.go`; Task 6 `web/tests/useSprintsSetting.test.js`; User Testing Guide steps 4 and 5 |
| US-3 | AC-8, AC-21, AC-22, AC-26 | VP-2, VP-5 | Task 6 `useSprintsSetting.test.js`; User Testing Guide step 8 |
| US-4 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 | VP-1 | Task 2 `internal/config/config_test.go`; Task 3 `domain_test.go` |
| US-5 | AC-7, AC-11, AC-20, AC-25, AC-28 | VP-2, VP-5 | Task 3 `writes_test.go`; Task 7 `SettingsModal.test.js`; User Testing Guide step 11 |
| US-6 | AC-10, AC-11, AC-23, AC-24, AC-31 | VP-2, VP-5 | Task 3 `writes_test.go`; Task 6 `useSprintsSetting.test.js`; User Testing Guide step 10 |
| US-7 | AC-8 to AC-16, AC-30 | VP-2, VP-3 | Task 3; Task 4 `sprints.txtar`, `internal/mcpserver/server_test.go`; Task 5 README |
| US-8 | AC-7, AC-20 | VP-2, VP-5 | Task 3 `api_test.go`; User Testing Guide step 9 |

## Phase 1: Mockup

A static mockup of the Settings modal with the Project section, which the user approves before Phase 3 builds it. It runs alongside Phase 2.

### Task 1: Settings modal mockup

**Kind:** peripheral (a static HTML file outside the build)
**Breaking cases:** the 390 px frame with the long path `.diskette/config.yml` in the section text (wrapping, targets sideways scroll); the read-only frame (disabled switch contrast in the dark theme, targets an unreadable label)

**Files:**

- Create: `docs/dev/in-progress/DEV-0185/progress/mockup/index.html` (gitignored by `local_kinds: progress`)

- [x] **Step 1: Build the mockup.** One self-contained HTML file, styled with today's CSS copied from `web/src/components/settings/SettingsModal.vue`, `SettingsSection.vue`, `SettingsCard.vue`, `web/src/components/controls/Switch.vue` and `ControlSelection.vue`, and the tokens in `web/src/styles/`. It shows the whole modal as it looks today (Appearance, Board with the Done column radios and the Epics switch, This board) plus the new section between Board and This board:

  ```
  SettingsSection (title "Project")
    #text: Kept in <code.settings-modal-code>.diskette/config.yml</code> with the project.
    SettingsCard (title "Sprints")
      Switch (label "Use sprints", hint "View and manage the sprints for the tickets.")
  ```

  Frames: 1440 px and 390 px, each in the light and the dark theme; the switch on, off, focused (keyboard focus ring), and disabled (read-only board, shown on and off). A toolbar switches theme and width, and a toast "Sprints turned off" is shown in the frame where the switch is off. A "Deviations" list at the top reads "None: the section reuses SettingsSection, SettingsCard and Switch as they look today".
- [x] **Step 2: Open it in a browser and check each frame.** No sideways scroll at 390 px; the hint wraps under the label as the Epics hint does.
- [x] **Step 3: Hand it to the user** with its absolute path, `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0185/progress/mockup/index.html`, and wait for approval before Phase 3. Record the approval date in the spec's opening line.

### Testing

- [x] **Unit** · N/A: a static mockup.
- [x] **Feature** · N/A: a static mockup.
- [x] **Verification** · the user approved the mockup on 2026-11-24, with the hint "View and manage the sprints for the tickets."

##### Manual

N/A: the user reviews the mockup.

## Phase 2: Server, CLI and MCP

The setting is read, written, reported and changed from every non-browser entry point; it ships and is testable without the web board.

### Task 2: The `sprints` key in `internal/config`

**Kind:** core (the file write every entry point goes through)
**Breaking cases:** a hand-written `config.yml` with 4-space list indent, a flow list, a quoted string, a comment after `sprints: true   # off for kanban` and no trailing newline (targets a write that re-renders or eats bytes); `sprints: yes` and an empty `sprints:` (targets a YAML 1.1 bool or a null read as off)

**Files:**

- Modify: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**

- Consumes: `store.Write(path string, data []byte, expectedHash string) (string, error)`; `fail.New(kind fail.Kind, message, hint string) error`.
- Produces:
  - `Config.Sprints *bool` with tag `yaml:"-"`, and `func (c *Config) UsesSprints() bool` (true unless `Sprints` points at false).
  - `func ReadSprints(dir string) (bool, error)`: the file's setting, true when the key is missing.
  - `func SetSprints(dir string, on bool) error`.

- [x] **Step 1: Write the tests.**
  - `TestASprintsKeyThatIsMissingReadsOn`: `Init` a project; `Load(dir).UsesSprints()` is true and `ReadSprints(dir)` is true.
  - `TestASprintsValueThatIsNotABooleanRefusesToLoad`: for `sprints: yes`, `sprints: "false"`, `sprints:` (null) and `sprints: [true]`, `Load` fails with message `config.yml sprints: must be true or false`, and `ReadSprints` fails with the same message.
  - `TestSetSprintsAppendsTheKey`: on an `Init` file, `SetSprints(dir, false)`; the file equals the old bytes plus `sprints: false\n`; with the trailing newline removed first, the result is old bytes plus `\nsprints: false\n`.
  - `TestSetSprintsChangesOnlyTheValue`: on the hand-written file from Breaking cases with `sprints: true   # off for kanban` in the middle, `SetSprints(dir, false)`; the file equals the input with `true` replaced by `false` on that line and nothing else (compare whole byte slices).
  - `TestSetSprintsLeavesAMatchingValueUnwritten`: with `sprints: false`, set the file's mtime to a fixed past time, `SetSprints(dir, false)`; bytes and mtime are unchanged.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/config/ -run 'Sprints'` fails on the assertions against stubs `ReadSprints` returning `true, nil` and `SetSprints` returning `nil`.
- [x] **Step 3: Implement.** In `internal/config/config.go`:
  - `sprintsValue(data []byte) (*yaml.Node, error)` unmarshals into `map[string]yaml.Node` and returns the `sprints` node, nil when missing. The node must be a scalar whose resolved tag is `!!bool`, so only `true`/`false` (any case yaml.v3 resolves) pass and `yes`, a quoted string and a null are refused:

    ```go
    n, ok := keys["sprints"]
    if !ok {
        return nil, nil
    }
    if n.Kind != yaml.ScalarNode || n.ShortTag() != "!!bool" {
        return nil, fail.New(fail.Validation, "config.yml sprints: must be true or false", "")
    }
    return &n, nil
    ```

  - `Load` calls `sprintsValue` on the data it read, after its `team` check, and sets `c.Sprints` from `n.Decode(&b)` when the node is present.
  - `ReadSprints` reads the file and decodes it the same way.
  - `SetSprints` reads the file and finds the node. A missing node reads as on: with `on` true it returns nil without writing, and with `on` false it appends `sprints: false\n`, adding `\n` first when the data does not end with one. When the node decodes to `on`, it returns nil without writing. Otherwise it replaces the value's bytes in place:

    ```go
    // Column counts characters; the text before a top-level value is the ASCII key, and the check below refuses
    // anything else.
    at := lineStart(data, n.Line) + n.Column - 1
    if at < 0 || at+len(n.Value) > len(data) || string(data[at:at+len(n.Value)]) != n.Value {
        return fail.New(fail.Validation, "config.yml sprints: cannot be changed in place", "set sprints: "+value+" in "+File+" by hand")
    }
    out := slices.Concat(data[:at], []byte(value), data[at+len(n.Value):])
    ```

    `lineStart(data, line)` is the byte offset after the `(line-1)`th `\n`. Before writing, `SetSprints` runs `sprintsValue(out)` and checks it decodes to `on`, then writes with `store.Write(path, out, "")`.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/config/`.
- [x] **Step 5: Commit.** `feat(config): read and write a project's sprints setting`

### Task 3: `Settings`, `SetSettings`, the meta field and `PATCH /api/v1/settings`

**Kind:** core (the shared service and route every client calls)
**Breaking cases:** `PATCH` with `{}` after the file was set to false by hand (targets a handler that writes a default true); a request from another device (targets a write past the `canWrite` guard, with the file left as it was)

**Files:**

- Modify: `internal/api/api.go`
- Create: `internal/domain/settings.go`
- Modify: `internal/httpserver/api.go`, `internal/httpserver/writes.go`, `internal/httpserver/server.go`
- Test: `internal/domain/domain_test.go`, `internal/httpserver/api_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**

- Consumes: `config.ReadSprints(dir string) (bool, error)`; `config.SetSprints(dir string, on bool) error`; `lock.Acquire(stateDir string) (*lock.Lock, error)` and `(*lock.Lock).Release() error`; `decodeBody(w, r, v any) bool`; `(s *Server) write(w, code string, fn func() (int, any, error))`.
- Produces:
  - `api.Settings struct { Sprints bool \`json:"sprints"\` }` and `api.Meta.Sprints bool \`json:"sprints"\``.
  - `domain.SettingsEdit struct { Sprints *bool }`.
  - `func (s *Service) Settings() (api.Settings, error)`.
  - `func (s *Service) SetSettings(e SettingsEdit) (api.Settings, error)`.
  - Route `PATCH /api/v1/settings`, body `{"sprints": <bool>}` with the field optional, answer 200 with `api.Settings`.

- [x] **Step 1: Write the tests.**
  - `internal/domain/domain_test.go`, `TestSetSettingsTurnsSprintsOffAndOn`: off, then on, each returning the setting and leaving `config.ReadSprints` matching; `SetSettings(SettingsEdit{})` returns the current setting and leaves the file's bytes unchanged.
  - `internal/domain/domain_test.go`, `TestTurningSprintsOffLeavesAnActiveSprintAlone`: plan and start a sprint with two tickets, hash every file under the tickets root, turn sprints off; every hash is unchanged.
  - `internal/httpserver/api_test.go`, `TestMetaReportsTheSprintsSetting`: the meta gives `"sprints": true`; after `config.SetSprints(dir, false)` straight on the file, the next meta gives `false`.
  - `internal/httpserver/writes_test.go`, `TestSettingsTurnsSprintsOff`: `PATCH /api/v1/settings` `{"sprints":false}` answers 200 `{"sprints":false}` and the file reads false; `{}` answers 200 `{"sprints":false}`; `{"sprints":"no"}`, `[]` and `{"sprint":false}` answer 400 with code `validation`.
  - `internal/httpserver/writes_test.go`, `TestSettingsIsRefusedFromAnotherDevice`: the request with a non-loopback `RemoteAddr`, as the existing another-device write tests build it, answers 403 and the file's bytes are unchanged.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/ ./internal/httpserver/ -run 'Settings|Sprints'` fails on the assertions (with stub `Settings`/`SetSettings` returning `api.Settings{Sprints: true}, nil` and the route registered to a handler answering `{"sprints":true}`).
- [x] **Step 3: Implement.**
  - `internal/domain/settings.go`: `Settings` calls `config.ReadSprints(s.cfg.Dir)`. `SetSettings` returns `s.Settings()` when `e.Sprints` is nil; otherwise it takes `lock.Acquire(s.cfg.StateDir())`, defers `Release`, calls `config.SetSprints(s.cfg.Dir, *e.Sprints)`, and returns `s.Settings()`.
  - `internal/httpserver/api.go`, `meta`: after `DocKinds`, `settings, err := s.svc.Settings()`; return the error; set `m.Sprints`.
  - `internal/httpserver/writes.go`: `settingsRequest struct { Sprints *bool \`json:"sprints"\` }` and `settings(w, r)`, which decodes with `decodeBody` and calls `s.write(w, "", ...)` returning `http.StatusOK` and `s.svc.SetSettings(domain.SettingsEdit{Sprints: in.Sprints})`. Its doc comment: "settings changes the project's settings the request names, as diskette sprint on and off do."
  - `internal/httpserver/server.go`, `New`: `s.mux.HandleFunc("PATCH /api/v1/settings", s.settings)` after the sprint routes.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/...`.
- [x] **Step 5: Commit.** `feat(api): report and change the sprints setting`

### Task 4: `diskette sprint on|off` and the MCP tool `settings_update`

**Kind:** peripheral (thin wiring over `SetSettings`, tested at the command and tool entry points)
**Breaking cases:** `diskette sprint off` run twice (targets a second run that errors or rewrites the file); `settings_update` with no arguments after the file was set to false (targets a tool that writes a default)

**Files:**

- Modify: `internal/cli/sprint.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Test: `cmd/diskette/testdata/sprints.txtar`, `internal/mcpserver/server_test.go`

**Interfaces:**

- Consumes: `func (s *Service) SetSettings(e domain.SettingsEdit) (api.Settings, error)`; `domain.SettingsEdit struct { Sprints *bool }`; `api.Settings struct { Sprints bool \`json:"sprints"\` }`; `(a *app) with(fn func(*domain.Service) error) error`; `(a *app) printJSON(v any) error`; `(h *handlers) call(fn func() (any, error)) (*mcp.CallToolResult, any, error)`.
- Produces: commands `diskette sprint on` and `diskette sprint off`; MCP tool `settings_update` with input `settingsInput struct { Sprints *bool \`json:"sprints,omitempty" jsonschema:"true to use sprints, false to stop; left out to keep the setting"\` }`.

- [x] **Step 1: Write the tests.**
  - `cmd/diskette/testdata/sprints.txtar`, a new block `# sprints can be turned off and on for the project` after the existing ones:

    ```
    diskette sprint off
    stdout '^sprints are off$'
    grep '^sprints: false$' .diskette/config.yml
    diskette sprint off
    stdout '^sprints are off$'
    grep -count=1 '^sprints:' .diskette/config.yml
    diskette sprint list
    stdout 'SPRINT-0001'
    diskette --json sprint on
    stdout '^\{"sprints":true\}$'
    grep '^sprints: true$' .diskette/config.yml
    diskette sprint on --help
    stdout 'saved as sprints: true in \.diskette/config\.yml'
    diskette sprint off --help
    stdout 'Existing sprints and the sprint commands are left as they are'
    ```

    `diskette sprint list` after the second `off` proves the sprint commands still answer with sprints off.
  - `internal/mcpserver/server_test.go`: add `settings_update` to the sorted `want` list in the tools test; a new `TestSettingsUpdateTurnsSprintsOff` calls `settings_update` with `{"sprints": false}`, expects `{"sprints": false}` and `config.ReadSprints` false, then calls it with `{}` and expects `{"sprints": false}` again.
- [x] **Step 2: Implement.**
  - `internal/cli/sprint.go`: `a.sprintUseCmd(on bool) *cobra.Command`, added twice to `sprintCmd`'s `AddCommand` after `sprintCompleteCmd`, with `args(0, "sprint on")` or `args(0, "sprint off")`; the group's `args` usage line becomes `sprint new|edit|start|add|remove|complete|on|off|list|show`. `Short`: "Turn sprints on for the whole project" or "Turn sprints off for the whole project". `Long`: "Turn sprints on for the whole project, saved as sprints: true in .diskette/config.yml." or "Turn sprints off for the whole project, saved as sprints: false in .diskette/config.yml. Existing sprints and the sprint commands are left as they are." It prints `sprints are on` or `sprints are off`, or `a.printJSON(settings)` with `--json`.
  - `internal/mcpserver/tools.go`: `settingsInput` and `settingsUpdate`, which calls `h.svc.SetSettings(domain.SettingsEdit{Sprints: in.Sprints})` through `h.call`.
  - `internal/mcpserver/server.go`: `mcp.AddTool(s, &mcp.Tool{Name: "settings_update", Description: "Turn sprints on or off for the whole project, saved in .diskette/config.yml; a field left out is kept. Returns the project's settings."}, h.settingsUpdate)` after `sprint_complete`.
- [x] **Step 3: Run the tests.** `go test ./cmd/... ./internal/...` passes.
- [x] **Step 4: Commit.** `feat(cli): turn sprints on or off from the CLI and MCP`

### Task 5: README Configuration section

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: documentation only.

**Files:**

- Modify: `README.md`

- [x] **Step 1: Write the section** after the paragraph about the Done column and before `## Building`:

  ```markdown
  ## Configuration

  A project's shared settings are in `.diskette/config.yml`, which git shares with the team. `sprints: false` turns sprints off for everyone: `diskette sprint off` and `diskette sprint on` change it, as do the Use sprints switch in the board's Settings and the MCP tool `settings_update`. Without the key, sprints are on.
  ```

- [x] **Step 2: Commit.** `docs: describe the sprints setting in the README`

### Testing

- [x] **Unit** · `internal/config/config_test.go`: missing key reads on; `yes`, `"false"`, null and a list refuse to load with `config.yml sprints: must be true or false`; append with and without a trailing newline; in-place change on the hand-written file, compared byte for byte; matching value leaves bytes and mtime unchanged. `internal/domain/domain_test.go`: off and on, an empty edit, an active sprint's files unchanged.
- [x] **Feature** · `internal/httpserver/api_test.go` and `writes_test.go`: the meta's `sprints` follows a file change; PATCH answers 200, keeps on `{}`, 400 on bad bodies, 403 from another device with the file unchanged. `cmd/diskette/testdata/sprints.txtar`: `sprint off` twice, `--json sprint on`, the `--help` text. `internal/mcpserver/server_test.go`: `settings_update` with and without `sprints`.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 (use the `verification` skill). Driven 2026-11-24 on a scratch project; the first run found `sprint on` writing `sprints: true` to a file with no key, fixed and re-driven. AC-1: pass (VP-1). AC-2: pass (VP-1). AC-3: pass (VP-1). AC-4: pass (VP-1). AC-5: pass (VP-1). AC-6: pass by reading `SetSettings` (VP-1). AC-7: pass (VP-2). AC-8: pass (VP-2). AC-9: pass (VP-2). AC-10: pass (VP-2). AC-11: pass by `TestSettingsIsRefusedFromAnotherDevice` (VP-2). AC-12: pass (VP-3). AC-13: pass (VP-3). AC-14: pass (VP-3). AC-15: pass (VP-3). AC-16: pass (VP-3). AC-17: pass (VP-4). AC-29: pass, 2 ms (VP-2). AC-30: pass (VP-3). AC-6 (the lock) is verified by reading `SetSettings` in `internal/domain/settings.go`: a held lock makes `lock.Acquire` wait its full timeout, too slow for a unit test.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the binary:

   ```
   go build -o /tmp/claude-1000/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project with a sprint:

   ```
   rm -rf /tmp/claude-1000/dk185/proj
   mkdir -p /tmp/claude-1000/dk185/proj
   cd /tmp/claude-1000/dk185/proj
   git init -q
   /tmp/claude-1000/dk185/diskette init --key ABC
   /tmp/claude-1000/dk185/diskette new 'Cache the config' --points 3
   /tmp/claude-1000/dk185/diskette new 'Fix the parser' --points 5
   /tmp/claude-1000/dk185/diskette sprint new 'Checkout polish'
   /tmp/claude-1000/dk185/diskette sprint add SPRINT-0001 ABC-0001 ABC-0002
   /tmp/claude-1000/dk185/diskette sprint start SPRINT-0001
   git add -A
   git commit -qm seed
   ```

3. Turn sprints off and expect only the config to change:

   ```
   /tmp/claude-1000/dk185/diskette sprint off
   git status --short
   git diff
   ```

   Expect `sprints are off`, `M .diskette/config.yml` alone, and a diff of one added line `+sprints: false`.
4. Edit `.diskette/config.yml` by hand: indent the `columns` list by 4 spaces, add `# kanban for now` after `sprints: false`, commit, run `sprint on`, and expect `git diff` to show only `-sprints: false   # kanban for now` and `+sprints: true   # kanban for now` (the comment and spacing kept).
5. Set `sprints: maybe` by hand and expect `/tmp/claude-1000/dk185/diskette list` to fail with `config.yml sprints: must be true or false`. Restore it with `git checkout .diskette/config.yml`.
6. Start the board in the foreground in a second shell: `/tmp/claude-1000/dk185/diskette serve --port 7785`.
7. Read the meta and expect `"sprints":true`:

   ```
   curl -s http://127.0.0.1:7785/api/v1/meta
   ```

8. Turn sprints off over the API and time it; expect `{"sprints":false}` and a time under 0.3:

   ```
   curl -s -w ' %{time_total}\n' -X PATCH -H 'Content-Type: application/json' -d '{"sprints":false}' http://127.0.0.1:7785/api/v1/settings
   ```

9. Send `{}`, then `{"sprints":"no"}`; expect `{"sprints":false}`, then a 400 with code `validation`.
10. In the first shell run `/tmp/claude-1000/dk185/diskette sprint on`, then read the meta again; expect `"sprints":true` with no server restart.
11. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/claude-1000/dk185`.

## Phase 3: The Settings switch

The board shows and changes the setting. Starts once the user approves the Phase 1 mockup.

### Task 6: `updateSettings` and `useSprintsSetting`

**Kind:** core (the optimistic change, its revert and the order of saves)
**Breaking cases:** off then on before the first save answers, with the first refused (targets a revert that overwrites the later toggle's state or a toast order that lies); a toggle while the meta has not loaded (targets a write with no project state)

**Files:**

- Create: `web/src/api/settings.js`, `web/src/composables/useSprintsSetting.js`
- Modify: `web/src/api/meta.js` (typedef)
- Test: `web/tests/useSprintsSetting.test.js`

**Interfaces:**

- Consumes: `send(method: string, url: string, body?: object) => Promise<object | null>` from `@/api/client.js`; `useMeta() => { meta: Ref<Meta | null>, canWrite: ComputedRef<boolean> }`; `useToast() => { toast(message: string, kind?: string) }`. The server answers `PATCH /api/v1/settings` with `{ sprints: boolean }`, or throws an `ApiError` whose `message` is the server's.
- Produces:
  - `updateSettings(fields: { sprints?: boolean }) => Promise<Settings>` in `web/src/api/settings.js`, with `@typedef {object} Settings` and `@property {boolean} sprints - Whether the project uses sprints.`
  - `Meta` typedef gains `@property {boolean} sprints - Whether the project uses sprints: config.yml's sprints key, true when it is missing.`
  - `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (value: boolean) => Promise<void> }`.

- [x] **Step 1: Write the tests** in `web/tests/useSprintsSetting.test.js`, mocking `@/api/settings.js` with `vi.hoisted` as `web/tests/useSprintWrites.test.js` mocks `@/api/sprints.js`, and resetting modules per test:
  - `reads on before the meta loads`: with `meta` null, `isUsingSprints` is true, and `setUsingSprints(false)` sends nothing.
  - `follows the meta`: with `meta.sprints` false, `isUsingSprints` is false.
  - `changes the meta before the server answers`: with a pending `updateSettings`, after `setUsingSprints(false)` the meta's `sprints` is false and `updateSettings` was called with `{ sprints: false }`.
  - `toasts the change once saved`: resolving the save toasts `Sprints turned off` with kind `success`; turning it on toasts `Sprints turned on`.
  - `puts the meta back and toasts the refusal`: `updateSettings` rejects with `Object.assign(new Error('only the machine serving this board can change its tickets'), { status: 403 })`; the meta's `sprints` is true again and a `warning` toast carries that message.
  - `saves two quick toggles in order`: from on, `setUsingSprints(false)` then `setUsingSprints(true)` before the first resolves, with the first rejected and the second resolved; the calls were `{ sprints: false }` then `{ sprints: true }`, in that order, the second sent only after the first settled, and the meta ends true with one warning toast and one `Sprints turned on`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- useSprintsSetting` fails on the assertions against a stub `setUsingSprints` that returns `Promise.resolve()`.
- [x] **Step 3: Implement.** `web/src/api/settings.js` exports `updateSettings = (fields) => send('PATCH', '/api/v1/settings', fields)` with JSDoc mirroring `createSprint` in `web/src/api/sprints.js`. `web/src/composables/useSprintsSetting.js` keeps a module-level `queue` promise:

  ```js
  const isUsingSprints = computed(() => meta.value?.sprints !== false);
  let queue = Promise.resolve();

  const setUsingSprints = (value) => {
    if (!meta.value || value === isUsingSprints.value) return queue;
    const before = isUsingSprints.value;
    meta.value.sprints = value;
    queue = queue.then(async () => {
      try {
        await updateSettings({ sprints: value });
        toast(value ? 'Sprints turned on' : 'Sprints turned off');
      } catch (e) {
        if (meta.value) meta.value.sprints = before;
        toast(e.message, 'warning');
      }
    });
    return queue;
  };
  ```

  The file's header comment says the setting is the project's, saved by the server in `config.yml`, and that a toggle changes the meta at once so this board follows before the server answers.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test -- useSprintsSetting`.
- [x] **Step 5: Commit.** `feat(web): change the project's sprints setting from the board`

### Task 7: The Project section in the Settings modal

**Kind:** peripheral (markup over `useSprintsSetting`)
**Breaking cases:** the read-only board (targets a switch that stays enabled); Space on the focused switch (targets focus lost after the save); both become User Testing Guide steps

**Files:**

- Modify: `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (value: boolean) => Promise<void> }`; `useMeta() => { meta, canWrite: ComputedRef<boolean> }`; `SettingsSection` props `title: string`, `text: string` and slot `text`; `SettingsCard` prop `title: string`; `Switch` model `Boolean`, props `label`, `hint`, `disabled`.

- [x] **Step 1: Write the tests** in `web/tests/SettingsModal.test.js`, a new `describe('SettingsModal Project section')` using the file's `mount(meta)`:
  - `orders the sections Appearance, Board, Project, This board`: the `h3` texts of `section[data-component="SettingsSection"]` read `Appearance`, `Board`, `Project`, `This board`.
  - `shows the copy`: the Project section's text reads `Kept in .diskette/config.yml with the project.`, its card title `Sprints`, the switch's label `Use sprints`, and the switch input's `aria-describedby` resolves to an element reading `View and manage the sprints for the tickets.`
  - `shows the project's state`: with `{ ..., sprints: false, can_write: true }` the switch input is unchecked and enabled.
  - `is disabled on a read-only board`: with `can_write: false` the switch input is disabled and shows the meta's state.
- [x] **Step 2: Implement.** In `SettingsModal.vue`, import `useSprintsSetting` and take `canWrite` from `useMeta`; between the Board section and the This board section add:

  ```
  SettingsSection (title "Project")
    #text: Kept in <code.settings-modal-code>.diskette/config.yml</code> with the project.
    SettingsCard (title "Sprints")
      Switch (:model-value isUsingSprints, @update:model-value setUsingSprints, label "Use sprints", hint "View and manage the sprints for the tickets.", :disabled !canWrite)
  ```

  Update the file's header comment to name the project's sprints setting. Apply any spacing the approved mockup changed through the existing containers' props.
- [x] **Step 3: Run the tests and lint.** `npm --prefix web test` and `npm --prefix web run lint` pass.
- [x] **Step 4: Check it in a real browser** at 1440 px and 390 px, light and dark: hover and keyboard focus on the switch, Space toggles it and focus stays, the toast appears, no sideways scroll at 390 px; compare with the approved mockup.
- [x] **Step 5: Commit.** `feat(web): add the Use sprints switch to Settings`

### Testing

- [x] **Unit** · `web/tests/useSprintsSetting.test.js`: on before the meta loads and no request; follows the meta; changes the meta before the answer; toasts `Sprints turned off` and `Sprints turned on`; puts the meta back with a `warning` toast of the server's message; two quick toggles saved in order with the first refused.
- [x] **Feature** · `web/tests/SettingsModal.test.js`: section order Appearance, Board, Project, This board; the copy and the switch's description; the state from the meta; disabled when `can_write` is false.
- [x] **Verification** · Spec VP-5 (use the `verification` skill). Driven 2026-11-24 in headless Chrome by the Task 7 and review-fix browser checks and the User Testing Guide rehearsal. AC-18: pass (VP-5). AC-19: pass (VP-5). AC-20: pass (VP-5). AC-21: pass (VP-5). AC-22: pass (VP-5). AC-23: pass, refused save ends on the saved value (VP-5). AC-24: pass, toast "Cannot reach the server." (VP-5). AC-25: pass by `web/tests/SettingsModal.test.js`, read-only state not driven in a browser (VP-5). AC-26: pass, focus kept after Space (VP-5). AC-27: pass at 390 px, no sideways scroll (VP-5). AC-28: pass for the label (12.63:1 light, 13.63:1 dark) and hint (5.92:1, 5.85:1); the section text uses `--text-dim`, the token of every other section text (VP-5). AC-31: pass by `web/tests/useSprintsSetting.test.js` and the two-click browser check (VP-5).

##### Manual *(covers VP-5)*

1. Build the web board and the binary:

   ```
   npm --prefix web run build
   go build -o /tmp/claude-1000/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project: `rm -rf /tmp/claude-1000/dk185/proj`, `mkdir -p /tmp/claude-1000/dk185/proj`, `cd /tmp/claude-1000/dk185/proj`, `git init -q`, `/tmp/claude-1000/dk185/diskette init --key ABC`.
3. Start the board in the foreground: `/tmp/claude-1000/dk185/diskette serve --port 7785`, and open http://127.0.0.1:7785 at 1440 px.
4. Open Settings (the gear in the app bar). Expect the Project section between Board and This board with the mockup's copy, and the switch on.
5. Press Tab until the "Use sprints" switch has the focus ring, then Space. Expect the switch off at once, the toast `Sprints turned off`, focus still on the switch, and `grep sprints /tmp/claude-1000/dk185/proj/.diskette/config.yml` printing `sprints: false`.
6. Click the switch. Expect it on and the toast `Sprints turned on`.
7. Stop the server with Ctrl+C, then click the switch. Expect it to go back on, and a warning toast `Cannot reach the server.`
8. Start the server again; set the browser to 390 px and the dark theme; reopen Settings. Expect no sideways scroll, the hint wrapped under the label, and readable text.
9. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/claude-1000/dk185`.

## User Testing Guide

*Rehearsed 2026-11-24: driven once, 2 steps corrected and re-driven.*
*Needs you: Walkthrough step 11 (a second device on your network), or nothing if you skip it.*

Setup has already been run for you; run it again only for a clean slate.

### Setup

1. Build the web board and the binary from the branch:

   ```
   cd /storage/development/lioneil/diskette
   npm --prefix web run build
   go build -o /tmp/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project with an active sprint:

   ```
   rm -rf /tmp/dk185/proj
   mkdir -p /tmp/dk185/proj
   cd /tmp/dk185/proj
   git init -q
   git config user.email ada@example.com
   git config user.name 'Ada Lovelace'
   /tmp/dk185/diskette init --key ABC
   /tmp/dk185/diskette new 'Cache the config' --points 3
   /tmp/dk185/diskette new 'Fix the parser' --points 5
   /tmp/dk185/diskette sprint new 'Checkout polish'
   /tmp/dk185/diskette sprint add SPRINT-0001 ABC-0001 ABC-0002
   /tmp/dk185/diskette sprint start SPRINT-0001
   git add -A
   git commit -qm seed
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Start the board in the foreground:

   ```
   cd /tmp/dk185/proj
   /tmp/dk185/diskette serve --port 7785
   ```

2. Open http://127.0.0.1:7785 and open Settings from the gear in the app bar.
3. Expect a Project section between Board and This board: "Kept in .diskette/config.yml with the project.", a Sprints card, and the "Use sprints" switch on with the hint "View and manage the sprints for the tickets." (US-1)
4. Click the switch. Expect it off at once and the toast "Sprints turned off". (US-2)
5. In a second shell, check the file and the history:

   ```
   cd /tmp/dk185/proj
   git status --short
   git diff
   ```

   Expect only `.diskette/config.yml` changed, by one added line `+sprints: false`; the sprint and ticket files are unchanged. (US-2, US-4)
6. Open `.diskette/config.yml` in an editor, add `   # kanban for now` after `sprints: false`, and save.
7. Back in Settings, press Tab until the switch has the focus ring and press Space. Expect it on, the toast "Sprints turned on", and focus still on the switch. (US-3)
8. Run `git diff` again. Expect the one line to read `+sprints: true   # kanban for now`, your comment and spacing kept. (US-4)
9. In the second shell run `/tmp/dk185/diskette sprint off`. Expect `sprints are off`. Close and reopen the board's tab, open Settings, and expect the switch off. (US-7, US-8)
10. Stop the server with Ctrl+C in its shell and click the switch. Expect the switch to stay off (it flips on for a moment and back) and a warning toast "Cannot reach the server." Start the server again with the command from step 1. (US-6)
11. Optional, on a second device: stop the server and start it with `/tmp/dk185/diskette serve --port 7785 --host 0.0.0.0`, open the LAN address it prints on a phone, and open Settings. Expect the switch disabled and showing off. (US-5)
12. In the second shell, try the agent path: `/tmp/dk185/diskette --json sprint on`. Expect `{"sprints":true}`. (US-7)
13. Stop the server with Ctrl+C.

### Cleanup

1. Remove the scratch project and binary:

   ```
   rm -rf /tmp/dk185
   ```
