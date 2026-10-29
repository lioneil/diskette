# CLAUDE.md

## Commits

Conventional Commits, subject line only. No trailers and no AI attribution of any kind.

## Team

This repo keeps `.diskette/team.yml` out of git through `.git/info/exclude`, so the team stays off the public repo while other projects commit theirs. In a fresh clone, run once:

```
printf '.diskette/team.yml\n' >> .git/info/exclude
go build -o /tmp/diskette ./cmd/diskette
/tmp/diskette team add lioneil --name "John Lioneil Dionisio"
/tmp/diskette whoami lioneil
make hooks
```
