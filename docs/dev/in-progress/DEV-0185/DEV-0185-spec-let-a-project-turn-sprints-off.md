# Let a project turn sprints off

Mockup approved 2026-11-24: progress/mockup/index.html beside this file, with the switch's hint changed to "View and manage the sprints for the tickets."

A project can turn sprints off for everyone from a "Use sprints" switch in the Settings modal, from `diskette sprint off` and `diskette sprint on`, from the MCP tool `settings_update` or from `PATCH /api/v1/settings`. The setting is a top-level `sprints: false` in `.diskette/config.yml`, so git shares it with the team, and every write changes only that line and leaves the rest of the file byte for byte as it was. The meta reports it as `sprints`, which DEV-0162 reads to decide what the board shows. A missing key means sprints are on, so existing projects and `diskette init` are unchanged.

## Decisions

- **A top-level `sprints` key in `config.yml`.** A missing key or `sprints: true` means sprints are on, and `sprints: false` means they are off. The user chose `config.yml` on 2026-11-21; a separate settings file was rejected for that reason. `diskette init` writes no key.
- **The write edits only the `sprints` line.** The service parses `config.yml` into a yaml.v3 node tree to find the top-level key's value, replaces that value's text on its line, or appends `sprints: false` (or `true`) when the key is missing, and writes nothing when the value already matches. Re-encoding the node tree, as `Config.AddMember` writes `team.yml`, was rejected: run with the pinned go.yaml.in/yaml/v3 v3.0.6 on a hand-written config, it changed list indentation from 4 to 2 spaces and the spacing before an inline comment.
- **The meta rereads the key on every read.** `diskette serve` loads the config once at start and its handlers share it, so writing the new value into that struct from a handler would race with readers. `Service.Settings` reads the key from the file each time, which also lets a change made by the CLI reach a running server without a restart.
- **Turning sprints off leaves an active sprint as it is.** The setting changes what the board shows (DEV-0162); sprint commands, the MCP sprint tools and the sprint routes keep working whatever it says, and turning sprints back on finds every sprint unchanged. Refusing the change while a sprint is active was rejected: nothing about the sprint conflicts with a board that shows every ticket.
- **CLI `diskette sprint on|off`, MCP `settings_update`, route `PATCH /api/v1/settings`.** The CLI commands join the sprint group, where `diskette sprint --help` lists them beside the commands a user already knows. The MCP tool and the route are named after the settings they change, take a `sprints` boolean, keep a field left out, as `ticket_update` does, and return the settings.
- **The switch changes at once and goes back on a refusal.** A toggle sets `meta.sprints` before the request, so the board that made the change follows at once, and restores it when the server refuses.
- **A board in another browser picks up the change when it next reads the meta:** on load, when the live-update stream reconnects (`useLiveUpdates`, `loadBoard({ fresh: true })`), when the sprint chip's details open (`useSprintChip`, `refreshToday`) and before a sprint starts (`useSprintActions`, `start`). A config event on the live-update stream is out of scope; the ticket accepted the next meta read.
- **A mockup first.** A static mockup of the Settings modal with the new Project section, at 1440 px and 390 px, in both themes, with the read-only state, is approved before the switch is built in Vue. The user approved it on 2026-11-24 with the hint "View and manage the sprints for the tickets."

## User Stories

**US-1. As a member of a project that works without sprints**, _I want a "Use sprints" switch in Settings that says it applies to the whole project_, **so that** _I know my change reaches everyone_. Where: this ticket.

**US-2. As that member**, _I want to turn the switch off and get the toast "Sprints turned off"_, **so that** _I know the project's setting was saved_. The switch moves at once, and the save answers within 300 ms on a local board. Where: this ticket.

**US-3. As a member who changed their mind**, _I want to turn the switch back on and get "Sprints turned on"_, **so that** _the project goes back to sprints_. Where: this ticket.

**US-4. As a teammate**, _I want the setting saved in `.diskette/config.yml` with every other byte of the file unchanged_, **so that** _git shares it and my hand edits and comments survive_. Where: this ticket.

**US-5. As a viewer on a read-only board**, _I want to see the project's state on a disabled switch_, **so that** _I know the setting even though I cannot change it_. Where: this ticket.

**US-6. As a member whose save is refused**, _I want the server's message as a toast and the switch put back_, **so that** _the switch never shows a state that was not saved_. Where: this ticket.

**US-7. As a CLI user or an agent**, _I want a command and an MCP tool that turn sprints on or off and report the state_, **so that** _I can change it without the browser_. Where: this ticket.

**US-8. As a member with the board open while someone else changes the setting**, _I want the board to pick up the change the next time it reads the meta_, **so that** _it follows the project_. Where: this ticket.

**US-9. As a member with sprints off**, _I want the board to show every ticket with no sprint banner_, **so that** _it works as a plain Kanban board_. Where: sibling: DEV-0162 Show only the active sprint's tickets on the board.

## Acceptance Criteria

- AC-1: The config loader shall read a missing top-level `sprints` key in `config.yml` as sprints on. (US-4)
- AC-2: If `config.yml`'s top-level `sprints` value is not a boolean, then the config loader shall refuse to load with `config.yml sprints: must be true or false`. (US-4)
- AC-3: When the sprints setting is changed and `config.yml` has a top-level `sprints` key, the service shall replace that key's value in place and leave every other byte of the file as it was. (US-4)
- AC-4: When the sprints setting is changed and `config.yml` has no top-level `sprints` key, the service shall append a `sprints:` line with the new value at the end of the file and leave every other byte of the file as it was. (US-4)
- AC-5: If the sprints setting is set to the value `config.yml` already gives it, then the service shall leave the file unwritten. (US-4)
- AC-6: The service shall make each settings change while holding the project's lock. (US-4)
- AC-7: The meta endpoint `GET /api/v1/meta` shall report the setting as a `sprints` boolean read from `config.yml` at the time of the request. (US-1, US-5, US-8)
- AC-8: When `PATCH /api/v1/settings` receives `{"sprints": false}` or `{"sprints": true}`, the server shall save the setting and answer 200 with the settings, such as `{"sprints": false}`. (US-2, US-3, US-7)
- AC-9: When `PATCH /api/v1/settings` receives a body with no `sprints` field, the server shall keep the setting and answer 200 with the settings. (US-7)
- AC-10: If `PATCH /api/v1/settings` receives a body that is not a JSON object or `null`, or a `sprints` value that is not a boolean or `null`, then the server shall answer 400 with a validation error. A `null` body or `"sprints": null` is read as a body with no `sprints` field. (US-6, US-7)
- AC-11: If `PATCH /api/v1/settings` comes from a board that may not change tickets, then the server shall answer 403 and leave `config.yml` unwritten. (US-5, US-6)
- AC-12: When `diskette sprint off` runs, the CLI shall save sprints off and print `sprints are off`. (US-7)
- AC-13: When `diskette sprint on` runs, the CLI shall save sprints on and print `sprints are on`. (US-7)
- AC-14: When `diskette sprint on` or `diskette sprint off` runs with `--json`, the CLI shall print the settings as JSON, such as `{"sprints":false}`. (US-7)
- AC-15: When the MCP tool `settings_update` is called with `sprints`, the MCP server shall save the setting and return the settings. (US-7)
- AC-16: When the MCP tool `settings_update` is called with no `sprints`, the MCP server shall keep the setting and return the settings. (US-7)
- AC-17: While a sprint is active, when sprints are turned off, the service shall leave every sprint file and every ticket file unwritten. (US-2)
- AC-18: The Settings modal shall show a section titled "Project", with the text "Kept in `.diskette/config.yml` with the project.", between the Board and This board sections. (US-1)
- AC-19: The Project section shall hold a card titled "Sprints" with a switch labelled "Use sprints" and the hint "View and manage the sprints for the tickets.", which is the switch's accessible description. (US-1)
- AC-20: The "Use sprints" switch shall show the `sprints` value the meta reports. (US-1, US-5, US-8)
- AC-21: When the "Use sprints" switch is toggled, the board shall set the meta's `sprints` to the new value before the request answers. (US-2, US-3)
- AC-22: When the server accepts a change from the switch, the board shall toast "Sprints turned off" or "Sprints turned on". (US-2, US-3)
- AC-23: If the server refuses a change from the switch and no later change is waiting, then the board shall put the meta's `sprints` and the switch back to the value the server last saved. (US-6)
- AC-24: If the server refuses a change from the switch, then the board shall toast the server's message as a warning. (US-6)
- AC-25: While the board may not change tickets, the "Use sprints" switch shall be disabled. (US-5)
- AC-26: When Space is pressed on the focused "Use sprints" switch, the switch shall toggle, and focus shall stay on it after the save answers. (US-2, US-3)
- AC-27: The Settings modal at 390 px shall show the Project section's text, the switch and its hint within the modal's width, with no sideways scroll. (US-1)
- AC-28: While the switch is enabled, the Project section's text and the switch's label and hint shall have a contrast of at least 4.5:1 against their background in both themes. (US-1)
- AC-29: When `PATCH /api/v1/settings` runs on a local board, the server shall answer within 300 ms. (US-2)
- AC-31: When the last waiting change from the switch has been answered, the board shall set the meta's `sprints` to the value the server last saved, whatever a meta read during the save gave. (US-2, US-6)
- AC-30: The `--help` of `diskette sprint on` and `diskette sprint off`, and the README's Configuration section, shall describe the `sprints` key. (US-7)

## Design

### `internal/config`: the key and its write

- `Load` takes the `sprints` node from the key map it already reads (`keys`, the check for a `team` key) and refuses a value that is not a boolean with `config.yml sprints: must be true or false`, as `Validate` words its other errors. `Config` holds no copy of the setting: `diskette serve` loads the config once, and every reader goes through `ReadSprints`.
- `SetSprints(dir string, on bool) error` reads `config.yml` and finds the top-level `sprints` value node. It replaces the value's bytes at the node's line and column with `true` or `false`, after checking the bytes there equal the node's value. When the key is missing and `on` is false, it appends `sprints: false`, adding a line ending first when the file does not end with one, and ending the line with `\r\n` when the file's lines do; a missing key with `on` true is already on and writes nothing. A file the appended line would not reach (one ending in a `...` or `---` marker, or a flow mapping) is refused with `config.yml sprints: cannot be added to this file`. When the value already reads `on`, it writes nothing. Before writing through `store.Write`, it checks the new text reads back as the new value, so a write never leaves a file `Load` refuses.
- A `sprints` value counts only when it is a scalar that yaml.v3 resolves to `!!bool`, so `true` and `false` pass and `yes`, a quoted `"false"` and an empty value are refused with the load error.
- `ReadSprints(dir string) (bool, error)` reads the file and decodes only the `sprints` key, the same way `Load` does, for the meta's per-request read.
- Tests in `internal/config/config_test.go`: the missing key reads on; `yes`, `"false"`, an empty value and a list refuse to load with the message; set in place on a hand-written file with comments, 4-space lists, flow lists and quoted strings, comparing the whole file byte for byte apart from the value; append with and without a trailing newline; no write when the value matches (the file's modification time and bytes unchanged).

### `internal/domain`: `Settings` and `SetSettings`

- `api.Settings{Sprints bool}` (`json:"sprints"`) is the JSON shape the route, the CLI and the MCP tool return.
- `Service.Settings() (api.Settings, error)` calls `config.ReadSprints`.
- `Service.SetSettings(e SettingsEdit) (api.Settings, error)` with `SettingsEdit{Sprints *bool}`: a nil field keeps the setting; otherwise it takes the repo lock (`lock.Acquire(s.cfg.StateDir())`, as `mutate` does) and calls `config.SetSprints`. It does not go through `mutate`, which refreshes the index and refuses while the active sprint file cannot be loaded, neither of which a config change needs. It returns `Settings()` read after the write.
- Tests in `internal/domain/domain_test.go`: set off and on; an edit with no field; an active sprint's file and its tickets' files unchanged by turning sprints off (AC-17).

### `internal/httpserver`: the meta field and the route

- `api.Meta` gains `Sprints bool` (`json:"sprints"`), filled by `meta` from `s.svc.Settings()`.
- `PATCH /api/v1/settings` decodes `{"sprints": <bool>}` into `domain.SettingsEdit`, refusing a body that is not an object or a non-boolean `sprints` with a validation error, calls `SetSettings` and answers the settings, as `writes.go`'s handlers decode and answer. The guard in `ServeHTTP` (`writing(r) && !s.canWrite(r)`) already refuses it from another device.
- Tests in `internal/httpserver/api_test.go` and `writes_test.go`: the meta's `sprints` before and after a write made straight to the file (AC-7); the route's 200 for off, on and an empty object; 400 for a bad body; 403 from another device with the file unchanged.

### `internal/cli`: `diskette sprint on` and `diskette sprint off`

- Two subcommands of `sprint`, added to `sprintCmd`'s list and its `args` usage line. Each calls `SetSettings` and prints `sprints are on` or `sprints are off`, lowercase like the other sprint confirmations (`started SPRINT-0001, 8 points committed`), or the settings with `--json`.
- `--help`: `on` reads "Turn sprints on for the whole project, saved as sprints: true in .diskette/config.yml." and `off` reads "Turn sprints off for the whole project, saved as sprints: false in .diskette/config.yml. Existing sprints and the sprint commands are left as they are."
- Tests in `cmd/diskette/testdata/sprints.txtar`, beside the other sprint commands: the printed line, the JSON, and the file afterwards.

### `internal/mcpserver`: `settings_update`

- A tool `settings_update` with an optional boolean `sprints`, described as "Turn sprints on or off for the whole project, saved in .diskette/config.yml; a field left out is kept. Returns the project's settings." It calls `SetSettings` and returns the settings.
- Tests in `internal/mcpserver/server_test.go`: a call with `sprints` false, then one with no field.

### Web: `updateSettings`, `useSprintsSetting` and the Settings modal

- `web/src/api/settings.js` exports `updateSettings(patch)`, sending `PATCH /api/v1/settings` through the client's `send`, with a `Settings` typedef. The `Meta` typedef in `web/src/api/meta.js` gains `sprints`.
- `web/src/composables/useSprintsSetting.js` returns `isUsingSprints`, a module-level computed of `meta.sprints` (true before the meta loads), and `setUsingSprints(isOn)`. It sets `meta.sprints` at once and saves after any save still waiting. It keeps the value the server last saved: a save that succeeds updates it and toasts "Sprints turned off" or "Sprints turned on"; a refused one toasts the error's message as a warning. When the last waiting save has been answered, it sets `meta.sprints` to the value the server last saved, which puts the switch back after a refusal and holds it against a meta read during the save.
- A new `web/src/components/settings/SettingsProjectSection.vue` holds the Project section, and `SettingsModal.vue` places it between Board and This board: `SettingsSection` titled "Project" with its text in the `text` slot (the path in the modal's existing `settings-modal-code` class), a `SettingsCard` titled "Sprints", and a `Switch` with `:model-value="isUsingSprints"`, `@update:model-value="setUsingSprints"`, the label, the hint and `:disabled="!canWrite"`. No new class; the approved mockup sets any spacing it needs through the existing containers.
- Tests: a new `web/tests/useSprintsSetting.test.js` (the value before the meta loads, the change before the answer, the success toasts, the restore and the warning on a refusal, two quick toggles ending on the last) and the Settings modal's test file (the section's copy and order, the switch's label, hint and description, disabled on a read-only board).

### Documentation

- The README gains a `## Configuration` section after the opening paragraphs, naming `.diskette/config.yml` as the project's shared settings and its `sprints` key, with the two commands that change it.

## Verification Plan

### VP-1: The key and the write (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6)

- **Preconditions:** a scratch project made with `diskette init`, and a copy of its `config.yml` edited by hand with comments, 4-space lists and a flow list.
- **Expectations:** a missing key reads as on; `sprints: maybe` refuses to load with the message; turning sprints off appends one line to the scaffolded file and changes only the value on the hand-edited one; setting the same value again writes nothing; the write happens under the lock.
- **Verified when:** `go test ./internal/config/... ./internal/domain/...` passes with the tests above, and `diff` of the hand-edited file before and after `diskette sprint off` shows only the `sprints` line.

### VP-2: The meta and the route (covers AC-7, AC-8, AC-9, AC-10, AC-11, AC-29)

- **Preconditions:** `diskette serve` running on a scratch project, in the foreground, and stopped afterwards.
- **Expectations:** the meta reports `sprints`; a PATCH changes it and answers the settings within 300 ms; an empty object keeps it; a bad body answers 400; a request from another device answers 403 and leaves the file as it was; a change made by `diskette sprint off` in another shell shows in the next meta read.
- **Verified when:** `go test ./internal/httpserver/...` passes, and `curl` against the running server shows each answer above, with `-w '%{time_total}'` under 0.3 for each PATCH.

### VP-3: The CLI and MCP (covers AC-12, AC-13, AC-14, AC-15, AC-16, AC-30)

- **Preconditions:** a scratch project and a built binary.
- **Expectations:** `diskette sprint off` and `on` print their lines and JSON and change the file; their `--help` describes the key; `settings_update` changes the setting and returns it, and keeps it with no field; the README has its Configuration section.
- **Verified when:** `go test ./...` passes, and the commands print their lines and JSON, change the file, and their `--help` names the `sprints` key in `.diskette/config.yml`.

### VP-4: An active sprint is left alone (covers AC-17)

- **Preconditions:** a scratch project with an active sprint holding two tickets.
- **Expectations:** turning sprints off changes `config.yml` and nothing else.
- **Verified when:** `git status --short` in the scratch project shows only `.diskette/config.yml` changed after `diskette sprint off`.

### VP-5: The Settings switch (covers AC-18, AC-19, AC-20, AC-21, AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-28, AC-31)

- **Preconditions:** the board served on a scratch project, opened in a real browser at 1440 px and at 390 px, in the light and the dark theme; the same board opened from another device without `--allow-writes` for the read-only state; the approved mockup beside the spec.
- **Expectations:** the Project section and its copy match the mockup and the criteria; toggling with the mouse and with Space changes the switch at once, toasts, and keeps focus on it; `config.yml` follows; a refused save (the server stopped, or the read-only board) puts the switch back and toasts the message; the read-only board shows the switch disabled with the project's state; nothing scrolls sideways at 390 px; the copy's contrast is at least 4.5:1 in both themes.
- **Verified when:** `npm --prefix web test` and `npm --prefix web run lint` pass, and a browser pass over hover, focus, the dark theme and 390 px shows each expectation.

## Amendments

- 2026-11-24, planning: AC-12 changed from "print `Sprints are off`" to "print `sprints are off`", and AC-13 from "print `Sprints are on`" to "print `sprints are on`". The CLI's other confirmations are lowercase, such as `started SPRINT-0001, 8 points committed`.
- 2026-11-24, planning: AC-14's example changed from `{"sprints": false}` to `{"sprints":false}`. The CLI prints compact JSON (`internal/cli/root.go`, `encode`).
- 2026-11-24, implementation: AC-19 changed from the hint "Changes the board for everyone on the project." to "View and manage the sprints for the tickets." The user chose the wording at the mockup review; the period matches the modal's other hints.
- 2026-11-24, review: AC-10 changed from "a body that is not a JSON object or a `sprints` value that is not a boolean" to also read a `null` body or `"sprints": null` as no field. `decodeBody` reads `null` that way on every route, and the MCP tool keeps a field left out.
- 2026-11-24, review: AC-23 changed from "back to the value before the toggle" to "back to the value the server last saved, once no later change is waiting". Two quick toggles, both refused, left the switch off while the file said on.
- 2026-11-24, review: AC-31 added. A meta read during a save could undo the switch while the save went through.
- 2026-11-24, review: AC-28 changed to hold while the switch is enabled. The disabled switch keeps today's shared `Switch` look at 0.45 opacity, which the approved mockup showed; WCAG 1.4.3 exempts inactive controls.
