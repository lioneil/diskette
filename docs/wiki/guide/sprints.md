---
publish: true
---

# Sprints

A sprint is a named period with a set of tickets and a record of what changed during it. Sprints are optional, and you can manage them from the command line, the board or [an agent](ai-agents-and-mcp.md).

## Turning sprints on and off

Sprints are on by default. To turn them off for the whole project:

```bash
diskette sprint off
```

To turn them on again:

```bash
diskette sprint on
```

This sets `sprints` in [`config.yml`](configuration.md), so commit the file to share the change. When sprints are off, the board hides the Planning page and the other sprint controls. The sprint files are kept, and the sprint commands still work.

## Planning a sprint

Create a sprint with a name, and optionally a goal and dates:

```bash
diskette sprint new "Login week" --goal "Everyone can log in"
```

Add tickets to it by code, and take them out again:

```bash
diskette sprint add SPRINT-0001 DEV-0001 DEV-0002
```

```bash
diskette sprint remove DEV-0002
```

You can also create a ticket straight into a sprint:

```bash
diskette new "Reset a password" -s SPRINT-0001
```

A closed sprint accepts no changes to its tickets.

## Starting

```bash
diskette sprint start SPRINT-0001
```

Only one sprint can be active. If the sprint has no start date, it starts today. If it has no end date, it ends two weeks after the start, counting both days. The tickets in the sprint at this moment are recorded as committed.

Wherever a command takes a sprint code, `current` names the active sprint. While a sprint is active, the Board shows only its tickets, and its header shows the sprint's code. Select the code to see the sprint's name, dates, goal and progress.

## Editing

```bash
diskette sprint edit current --goal "Everyone can log in and out"
```

The flags are `--name`, `--goal`, `--start` and `--end`. The name and goal can change in any state. The dates of a closed sprint cannot change, and an active sprint keeps both dates with a start no later than today. An empty value clears the goal, or a date of a planned sprint.

## Completing

```bash
diskette sprint complete current
```

The tickets in a resolved column, `done` or `archived` by default, are recorded as completed. Every other ticket moves to the planned sprint with the lowest number, and is recorded as moved. With no planned sprint, those tickets leave the sprint and return to the backlog. Their columns do not change.

## Points

Set points with `--points` when you create or edit a ticket:

```bash
diskette edit DEV-0001 --points 3
```

Points are whole numbers. A sprint shows them as done out of total, for example `3/10`:

```bash
diskette sprint list
```

To print the dates, the goal, the tickets and the totals of each record:

```bash
diskette sprint show SPRINT-0001
```

## The sprint file

Each sprint is a file in the `sprints/` folder of the tickets folder, such as `docs/dev/sprints/SPRINT-0001-login-week.md`. A closed one looks like this:

```markdown
---
name: Login week
state: closed
start: 2026-12-25
end: 2027-01-07
committed:
  - {code: DEV-0001, points: 5}
  - {code: DEV-0002, points: 3}
added:
  - {code: DEV-0004, points: 2, at: "2026-12-25T13:39:23+08:00"}
closed: 2026-12-25T13:39:23+08:00
completed:
  - {code: DEV-0002, points: 3}
moved:
  - {code: DEV-0001, points: 5, to: SPRINT-0002}
  - {code: DEV-0004, points: 2, to: SPRINT-0002}
---

## Goal

Everyone can log in

## Retro
```

`state` is `planned`, `active` or `closed`. The `added` and `removed` lists record changes made after the start. Changes made by hand or pulled from a teammate are logged the next time Diskette writes a ticket or reads a sprint. Write your retrospective under `## Retro`, which Diskette leaves as it is.

## Epics

An epic is a ticket of type `epic` that groups other tickets. Set it as their parent:

```bash
diskette new "Accounts" -t epic
```

```bash
diskette edit DEV-0001 --parent DEV-0003
```

An epic cannot join a sprint, so add its tickets to sprints instead. Its tickets can be spread over several sprints. The column of the epic follows its tickets, as described in [Ticket files](ticket-files.md), and the Planning page shows its progress.
