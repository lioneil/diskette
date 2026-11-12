<!--
Title: a Conventional Commits subject, e.g. `fix(web): keep focus on the card after a move`.
Remove any section that is N/A or left empty. Open as Draft until the checks pass.
-->

## Summary

<!-- What changes and why, in plain words. A list for the parts. -->

## Behaviour change

<!-- What a user of the board, CLI, MCP or API now sees differently. -->

## Upgrading

<!-- Steps a project takes after upgrading: `diskette doctor --fix`, an index rebuild, a new config key. -->

## Screenshots (optional)

<!-- Web changes: before and after, at 1440 px and 390 px, light and dark theme. -->

## Checks

- [ ] `gofmt -l`, `go vet ./...`, `go test ./...`, `go build ./cmd/diskette`
- [ ] `cd web && npm run lint && npm run lint:rules && npm test && npm run build`
- [ ] Ran the change in a scratch project: <!-- the case you ran -->
- [ ] Web changes: keyboard only, both themes, 390 px with no sideways scroll

## Before merge

- [ ] The ticket's bar is in this branch (a feature's spec criteria, a bug's Expected result, a task's or an epic's Done when), or the ticket was split
- [ ] Feature tickets: every Feature checklist item is delivered
- [ ] `--help`, README or wiki updated where behaviour changed
