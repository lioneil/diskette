---
publish: true
---

# Getting started

This walkthrough sets up a project and takes a ticket through it. You need Diskette [installed](installation.md) and git with your name and email set.

The output below is what a command prints into a pipe or a file. A terminal adds colors and labels such as `INFO`.

## Set up the project

Make a project folder. An existing repository works the same way:

```bash
mkdir shop
```

```bash
cd shop
```

```bash
git init
```

```bash
diskette init --key DEV
```

```
initialised DEV in docs/dev
```

`DEV` is the key that every ticket code starts with. Without `--key`, Diskette takes it from the folder name. `init` also adds you to the team, using your git name and the part of your email before the `@`. To see your handle:

```bash
diskette whoami
```

```
ada (Ada Lovelace), the team member matching your git user
```

The examples use `ada`. Type your own handle in its place.

## Create tickets

```bash
diskette new "Show the sprint goal on the board"
```

```
DEV-0001	docs/dev/backlog/DEV-0001/DEV-0001-ticket-show-the-sprint-goal-on-the-board.md
```

Flags set the other fields. This one is a bug with high priority and a label:

```bash
diskette new "Fix the login form" -t bug -p High -l web
```

```
DEV-0002	docs/dev/backlog/DEV-0002/DEV-0002-ticket-fix-the-login-form.md
```

## List and show

```bash
diskette list
```

```
ID        P  STATUS   ASSIGNEE  TITLE
DEV-0001  3  backlog            Show the sprint goal on the board
DEV-0002  2  backlog            Fix the login form
```

`P` is the priority as a number, from 1 for Critical to 5 for Trivial. You can filter the list by a field:

```bash
diskette list type=bug
```

To read one ticket:

```bash
diskette show DEV-0002
```

The first part of the output is the fields:

```
code      DEV-0002
title     Fix the login form
status    backlog
type      bug
priority  High
reporter  ada
labels    web
created   2026-12-25T13:39:13+08:00
updated   2026-12-25T13:39:13+08:00
path      docs/dev/backlog/DEV-0002/DEV-0002-ticket-fix-the-login-form.md
hash      e9473130454fa9438145859b6b773395419481f0cd5ce6b93b387ee3532c4fd8
```

The body follows. A new ticket starts with the headings of its type, such as Steps to reproduce for a bug. Open the file in your editor and replace the comments in angle brackets with your text.

## Edit, move and comment

Assign the bug to yourself and give it 3 story points:

```bash
diskette edit DEV-0002 -a ada --points 3
```

```
DEV-0002	docs/dev/backlog/DEV-0002/DEV-0002-ticket-fix-the-login-form.md
```

Start work on it:

```bash
diskette move DEV-0002 in-progress
```

```
DEV-0002	docs/dev/in-progress/DEV-0002/DEV-0002-ticket-fix-the-login-form.md
```

The ticket's folder moved to `in-progress`. The columns are `backlog`, `todo`, `in-progress`, `review`, `done` and `archived`.

```bash
diskette comment DEV-0002 "The form accepts an empty password."
```

```
20261225-133920-ada	docs/dev/in-progress/DEV-0002/comments/DEV-0002-comment-20261225-133920-ada.md
```

The first value is the comment's ID. Pass it to `diskette comment edit` or `diskette comment delete` to change or remove the comment.

```bash
diskette list
```

```
ID        P  STATUS       ASSIGNEE  TITLE
DEV-0001  3  backlog                Show the sprint goal on the board
DEV-0002  2  in-progress  ada       Fix the login form
```

## Open the board

```bash
diskette serve --open
```

```
serving shop at http://localhost:7700
```

Your browser opens the board. If port 7700 is in use, Diskette takes the next free port and prints that address. A change you make here, or in another terminal, shows on the board at once. Press Ctrl+C to stop the server. [Boards and the system tray](boards-and-tray.md) covers running it in the background.

## Commit the files

The tickets are ordinary files, so commit them with git:

```bash
git add .diskette .gitattributes docs/dev
```

```bash
git commit -m "docs: add the first tickets"
```

Diskette's ignore files keep its local index and your handle setting out of the commit. `.diskette/team.yml` is committed, so team members' names are visible to anyone who can read the repository.

## Next steps

- [Ticket files](ticket-files.md) explains the folders and files.
- [Teams](teams.md) covers working with other people.
- [AI agents and MCP](ai-agents-and-mcp.md) connects an agent to the same tickets.
- [Commands](commands.md) lists every command and flag.
