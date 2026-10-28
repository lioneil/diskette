# CLAUDE.md

## Commits

Conventional Commits, subject line only. No trailers and no AI attribution of any kind.

## Team

This repo keeps `.diskette/team.yml` out of git through `.git/info/exclude`, so the team stays off the public repo while other projects commit theirs. In a fresh clone, run once (build the binary first with `go build -o /tmp/diskette ./cmd/diskette` when `diskette` is not on the PATH):

```
printf '.diskette/team.yml\n' >> .git/info/exclude
diskette team add lioneil --name "John Lioneil Dionisio"
diskette whoami lioneil
```
