# CLAUDE.md

The development rules for this repo are the `claude/*.md` sections and the `skills/` folder in `lioneil/agent-kit`. A local machine loads them from the agent-kit install in `~/.claude`. A cloud session has no install: attach `lioneil/agent-kit`, clone it, read every `claude/*.md` file before starting work, and read a skill's `SKILL.md` before using it. The `tracker` CLI is `tools/tracker/tracker.py` in that repo; run it as `python3 <clone>/tools/tracker/tracker.py`.

## Branches

Name a feature branch `feature/{subject}` and a bug-fix branch `bugfix/{subject}`.

## Commits

Conventional Commits, subject line only. No trailers and no AI attribution of any kind.

## Process vocabulary

Follow agent-kit's `claude/process.md`. Ticket codes (`DEV-0001`), phase, task and step labels, acceptance criteria, and references to specs or plans never appear in source, comments, tests, fixtures, config, commit messages, or PR descriptions. A commit message describes what the change does, even when the diff is only `docs/`.
