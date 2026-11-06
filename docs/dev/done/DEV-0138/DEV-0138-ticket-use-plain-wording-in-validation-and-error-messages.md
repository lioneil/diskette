---
title: Use plain wording in validation and error messages
type: bug
priority: Low
assignee: lioneil
reporter: lioneil
labels: [web, cli]
points: 1
sprint: SPRINT-0003
created: 2026-11-06T22:11:39+08:00
updated: 2026-11-06T22:19:01+08:00
resolved: 2026-11-06T22:19:01+08:00
rank: 140288
---

Validation and error messages use casual wording ("A sprint needs a name") where users expect the familiar pattern ("Sprint name is required"). Reported by the owner on 2026-11-06.

### Steps to Reproduce

1. Open the Planning page at `http://localhost:7700/planning`.
2. Press Plan a sprint, clear the name and press Save.

### Expected Result

The field shows "Sprint name is required".

### Actual Result

The field shows "A sprint needs a name". The same wording appears in seven other messages:

- `web/src/composables/useNewTicketModal.js` and `useTitleEdit.js`: "A ticket needs a title", which becomes "Title is required".
- `internal/domain/sprints.go` (two places): "a sprint needs a name", which becomes "sprint name is required".
- `internal/domain/sprints.go`: "an active sprint needs an end date", which becomes "end date is required for an active sprint".
- `internal/domain/validate.go`: "a ticket needs a title", which becomes "title is required".
- `internal/httpserver/writes.go`: "the request needs a JSON body", which becomes "request body is required".
- `internal/httpserver/mcp.go`: "the MCP endpoint needs a bearer token", which becomes "bearer token is required".

### Environment

Every browser and the CLI, API and MCP: the server messages reach all of them.

### Severity / Impact

Low: wording only. Every user who leaves a required field empty sees it.

### Additional Information

- Error: `A sprint needs a name`
- Where: `web/src/composables/useSprintDialog.js` (the name check in `save`)
- Logs / screenshots: the owner's report in chat.
- Suspected cause: the messages were written in a conversational voice. The rule from now on: "<Field> is required", "<Field> must be ...", "Cannot <action>", "<Thing> not found".

**Done when:** none of the eight messages remains, the tests that assert them use the new wording, and `npm run lint`, `npm test`, `go test ./...` and `go vet ./...` pass.
