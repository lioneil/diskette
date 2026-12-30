---
title: Move Edit sidebar and Edit footer to the wiki header
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 2
parent: DEV-0005
created: 2026-12-31T00:43:46+08:00
updated: 2026-12-31T00:43:46+08:00
---

### Goal

**As a writer who organizes the wiki**, _I want Edit sidebar and Edit footer in the Wiki page's header_, **so that** _I find them where the actions for the whole wiki are, and a page's menu holds only that page's actions_.

### Need / Pain / Gain

Edit sidebar and Edit footer are in the More actions menu of the open page, between Copy file path and Rename page. They act on the whole wiki, so a writer can take them for actions on that page. The gap was found on 2026-12-29 in the review of DEV-0194, which put them there.

### Business Value

Each menu has one subject, so a writer finds the sidebar and footer without opening a page's menu, and is less likely to edit the wrong file.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A: both actions are rare, and the header's menu is reached with Tab.

#### Context menu entry

Unchanged: the menu of a row in the page tree does not hold the two entries.

#### Keyboard navigation

Tab reaches the new menu button beside New page. Enter and Space open the menu, the arrow keys move through it, Enter picks an entry, and Escape closes it and returns the focus to the button. Picking an entry moves the focus into the editor, as it does today.

#### Accessibility

The header's button and the page's More actions button are on screen together, so the header's has an accessible name of its own, such as "More wiki actions". The focus ring and the contrast in both themes come from the existing button and menu.

#### Components and styling

Proposed: a three-dots menu in the header, next to New page, that holds Edit sidebar and Edit footer. It reuses `DropMenu` and `OverflowButton` as `WikiPageActions.vue` does, with the icons `IconPanelLeft` and `IconPanelBottom`. The page's own menu keeps Copy link, Copy file path, Rename page and Delete page. A mockup is needed.

#### Responsive layout

At 1440 px the button is beside New page. At 390 px the header holds the Pages button, New page as an icon and the new button in one row, with no sideways page scroll.

#### Read-only board

A viewer who cannot write does not see the header's menu, as they do not see New page. The server's refusals are unchanged.

#### Empty, loading and error states

The header's menu is available on every wiki address, including one whose page is not found and a wiki with no pages. The editor opens empty for a sidebar or footer that does not exist yet, as today. The toasts are unchanged.

#### Live updates

Unchanged

#### CLI, MCP and API parity

Unchanged: `diskette wiki write` and `wiki_write` already write both pages.

#### Bulk operations

N/A

#### Documentation

N/A: no page of the guide or the README names the two entries.

### Out of Scope

- Changing how the sidebar and footer are edited, saved or closed.
- Other actions for the whole wiki.

### Additional information

- Source: the review comment of 2026-12-29 on DEV-0194.
- Design: mockup needed. The spec of DEV-0194 records the present place as an approved decision, "Edit sidebar and Edit footer are in the three-dots menu", and this ticket replaces it.
- Where: `web/src/composables/useWikiPageActions.js:12` (`PARTS`, the two entries, and their handlers in `actions`), `web/src/components/wiki/WikiMainWindow.vue:36` (`PageHeader`, which holds `WikiNewPageButton`).
