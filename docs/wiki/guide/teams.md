---
publish: true
---

# Teams

The team of a project is the list of people and agents in `.diskette/team.yml`. Their handles are used for assignees, comment authors and mentions, and ticket codes are reserved so that two clones do not take the same one.

## The team file

```yaml
- handle: sam
  name: Sam Example
- handle: claude
  name: Claude
  kind: agent
- handle: mara
  name: Mara Silva
  email: mara@example.com
```

`handle` uses lowercase letters, digits and hyphens, and starts with a letter or a digit. `name` is the display name. `email` is optional and helps Diskette recognize a member from git. `kind: agent` marks an [AI agent](ai-agents-and-mcp.md).

`diskette init` adds you to the team when git has a user email. The handle comes from the part before the `@`.

## Adding members

```bash
diskette team add mara --name "Mara Silva" --email mara@example.com
```

```bash
diskette team add claude --agent --name Claude
```

| Flag | Effect |
|---|---|
| `--name` | the display name. The default is the handle |
| `--email` | the email address |
| `--agent` | the member is an agent |

To see the team:

```bash
diskette team list
```

Commit `team.yml` so that your teammates get the change. To change or remove a member, edit the file.

## Who you are

```bash
diskette whoami
```

The command prints your handle and where it came from. Diskette takes the first of these:

1. The handle set for this clone in `.diskette/local.yml`.
2. The team member whose email is your git `user.email`.
3. The team member whose name is your git `user.name`.
4. A handle made from the part of your git email before the `@`, or from your git name.
5. A handle made from your machine login.

A handle from the last two steps may not be on the team. In that case `whoami` prints a warning with the `team add` command to run, and no ticket can be assigned to you until you run it. To use a particular handle in this clone:

```bash
diskette whoami mara
```

## Code reservation

Before it creates a ticket, Diskette reserves the number on the git remote. The counter is a hidden ref, `refs/diskette/sequence`, which only moves forward, so two clones cannot reserve the same number. The first reservation reads the ticket folders on every branch of the remote, which protects codes that are not merged yet. [Configuration](configuration.md) shows how to choose the remote or turn this off.

If the remote cannot be reached, the ticket is still created, with a warning:

```
warning: DEV-0013 is not reserved on origin (could not reach origin); diskette doctor finds a clash after a merge
```

## Merge driver

Two branches that both create tickets change `.diskette/sequence`. A git merge driver resolves this to the larger number of each key. `diskette init` adds the line to `.gitattributes` and sets up the driver in your clone. Git does not copy that setup to other clones, so each teammate runs this once after cloning:

```bash
diskette doctor --fix
```

Git has to find `diskette` on the `PATH` to run the driver. GitHub does not run it, so a pull request can show a conflict in `.diskette/sequence`. Merge the base branch on your computer to resolve it.

## Duplicate codes

A duplicate can appear when a ticket was created without a reservation. After the merge, `diskette check` reports it:

```
duplicate  DEV-0013  2 tickets share this code
```

`diskette doctor --fix` keeps the ticket that was created first and gives the other one a new code. To choose which ticket changes, pass the path of its file to `renumber`:

```bash
diskette renumber docs/dev/backlog/DEV-0013/DEV-0013-ticket-offline-in-the-first.md
```

Renumbering renames the files, updates the code and the links inside them, and lists other files that still mention the old code. Review those yourself.

## Mentions

Write `@handle` in a comment to name a member:

```bash
diskette comment DEV-0001 "Ask @claude to write the spec."
```

Every handle mentioned has to be on the team, or the comment is refused. Text inside code spans and code blocks is not read as a mention, and neither is an email address.

On the board, typing `@` in a comment or a description opens a list of the team, and a handle on the team reads in the link color.
