---
title: Warn when a lane passes its ticket limit
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 8
created: 2026-11-20T19:23:17+08:00
updated: 2026-11-20T19:23:48+08:00
rank: 171008
---

### Goal

**As a team limiting its work in progress**, _I want to give each lane a suggested number of tickets, and see the lane's header turn red with a warning icon once it holds more_, **so that** _we notice too much work in a lane at a glance, while every move still goes through_.

### Need / Pain / Gain

A lane holds any number of tickets today, so nothing on the board shows that In Progress has grown past what the team can work on at once. The user wants In Progress kept to 2 tickets and Review to 4, for example. The limit is advice only: a move that passes it goes through, and the board only shows it. Asked for by the user on 2026-11-20.

### Business Value

Too much work in progress shows on the board as it happens, so the team finishes tickets before starting more.

### Feature checklist

#### Settings entry

Each lane can have a limit, a whole number of 1 or more; a lane with none shows no warning, which is the default for every lane. The limits are kept in `.diskette/config.yml` under `workflow.limits`, keyed by column, since they are the team's policy:

```
workflow:
  limits:
    in-progress: 2
    review: 4
```

The Settings modal's "This board" section lists the shown lanes, each with a number field for its limit, empty for none. A writer's change saves to `.diskette/config.yml`; a viewer sees the fields read-only.

#### Keyboard shortcut

None: setting a limit is rare, and the warning icon is reached with Tab.

#### Context menu entry

N/A: lanes have no context menu today. The warning popover links to the Settings field.

#### Keyboard navigation

The warning icon is a button in the lane header's Tab order, after the lane's title. Enter or Space opens its popover with focus in it; Escape closes it and returns focus to the icon. In Settings, each limit field is reached with Tab, and Up and Down step its number.

#### Accessibility

The warning shows as both color and an icon. The icon button is named "3 tickets, over the limit of 2", and its tooltip says the same. The popover is a dialog named by its heading. The red header keeps its text at 4.5:1 contrast or better in both themes. A lane passing its limit is announced once through `useAnnounce`, such as "In Progress is over its limit: 3 of 2". With reduced motion the header changes color with no transition.

#### Components and styling

The lane header in `KanbanColumn.vue` (`kanban-column-head`) takes the error color of the design tokens while the lane is over its limit. The icon is `IconTriangleAlert` (`web/src/components/icons/IconTriangleAlert.vue`) in an icon `Button`, and the popover is `Popover` (`web/src/components/containers/Popover.vue`), which reads "In Progress holds 3 tickets. Its limit is 2." with a "Change the limit" button that opens Settings at that lane's field. The Settings fields reuse `SettingsCard` and `TextField`. A mockup of a lane under, at and over its limit, the open popover and the Settings fields, at 1440 px and 390 px in both themes, is approved before the build.

#### Responsive layout

At 1440 px the icon is after the lane's title in the header. At 390 px the lanes keep their phone layout and the icon stays in the header; the popover is a bottom sheet, as the app's popovers are on a phone. No sideways page scroll.

#### Read-only board

A viewer (`can_write` false) sees the red header, the icon and the popover, with no "Change the limit" button, and the Settings fields read-only. The server refuses a viewer's change to the limits.

#### Empty, loading and error states

A lane at or under its limit, or with no limit, looks as it does today. The count includes every ticket in the lane, whatever the filters and the search show, and leaves out epics, which follow their tickets through the lanes. A Settings field that holds 0, a negative number or text shows "Limit must be a whole number of 1 or more" and is not saved. A saved change shows the toast "Limit saved", and a failed save "Cannot save the limit".

#### Live updates

A ticket moved from the CLI, an agent or another browser updates each lane's count, and so its warning, as the board updates today. A limit changed in `.diskette/config.yml` by hand, or from another browser, applies on the next board update. Two browsers saving a limit at once: the later save wins, as other config writes do.

#### CLI, MCP and API parity

The limits are read from `.diskette/config.yml`, which the CLI and agents edit as text. `diskette move` prints a warning to stderr after a move that takes a lane past its limit, such as `warning: in-progress holds 3 tickets, over its limit of 2`, and still exits 0. The MCP move tool's result carries the same line. The `/api/v1` board response carries each column's limit, and a new route saves the limits for the Settings fields.

#### Bulk operations

Moving several selected tickets into a lane goes through whatever the limit, and the lane shows its warning once the move is done. A partly refused batch is reported as today.

#### Documentation

The README's config section and the wiki page on `.diskette/config.yml` describe `workflow.limits`, and `diskette move --help` mentions the warning.

### Out of Scope

- Refusing a move that passes a limit.
- A limit per assignee or per swimlane.
- Counting a lane's tickets by points.

### Additional information

- Source: the user's request on 2026-11-20: "a configurable suggested number of tickets that a lane can hold. Use case: In Progress should only hold 2 tickets at a time, Review 4 tickets, etc. When they exceed, let the user know by pure visual cue only via painting the lane header red and a warning icon appearing + a tooltip, or maybe the icon is clickable that shows a popover dialog".
- Design: a mockup, approved before the build.
- Related: none.
- Open questions: none. The icon is clickable with a popover, since a tooltip alone cannot be reached on a phone. Breaking point: at 8 points, the Settings fields and their save route can split into their own ticket, leaving the config key, the board's warning and the CLI line.
