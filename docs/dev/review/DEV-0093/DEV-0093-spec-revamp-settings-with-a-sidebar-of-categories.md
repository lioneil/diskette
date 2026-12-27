# Revamp Settings with a sidebar of categories

Settings lists its categories in a sidebar and shows one at a time, so a setting is found by its category. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **The title is inside a gray sidebar** that runs the full height of the dialog, with the close button at the top right. The option rejected is the title across the top. The user chose it on 2026-12-27.
- **Each category has an icon.** The user chose it on 2026-12-27.
- **About is the last category.** The user asked for it on 2026-12-27. It shows the same logo, description, version, license and source as the About dialog, from one shared part.
- **The user menu's About still opens its own dialog.** Nobody asked for that to change.
- **Settings stays a dialog** and keeps one height, so it does not jump between categories.
- **The category is not remembered.** Settings opens on Appearance, unless the caller names a category.

## User Stories

**US-1. As someone changing how the board works**, _I want Settings to list its categories_, **so that** _I can go straight to the one I want_. Where: this ticket.

**US-2. As someone who uses the keyboard or a screen reader**, _I want to move between categories with the arrow keys_, **so that** _I can use Settings without a mouse_. Where: this ticket.

**US-3. As someone on a phone**, _I want to open one category at a time and go back_, **so that** _it fits my screen_. Where: this ticket.

**US-4. As someone who wants to know the version**, _I want About in Settings_, **so that** _I find it where I look for it_. Where: this ticket.

**US-5. As the author of another feature**, _I want to open Settings on a named category_, **so that** _I can link to a setting_. Where: this ticket.

## Acceptance Criteria

- AC-1: When Settings opens, the board shall show a sidebar with Appearance, Board, Project, This board and About, in that order, each with an icon, and Appearance chosen. (US-1)
- AC-2: When the user picks a category, the area beside the sidebar shall show only that category's settings. (US-1)
- AC-3: Every existing setting shall keep its behavior, wording and storage. (US-1)
- AC-4: The dialog shall keep one height for every category, and a category that does not fit shall scroll while the sidebar stays. (US-1)
- AC-5: When the user presses Up or Down in the sidebar, the board shall show the previous or the next category and go round at the ends, and Home and End shall show the first and the last. (US-2)
- AC-6: The sidebar shall be a vertical `tablist` named "Settings", with one Tab stop, each category a `tab` that controls the `tabpanel` it labels. (US-2)
- AC-7: When Settings opens, the focus shall be on the chosen category at desktop widths and on the first category on a phone. Tab shall stay inside the dialog. When a phone's list widens into the sidebar, the focus shall move to the chosen tab. (US-2)
- AC-8: Mod+, shall open and close Settings as before, and Escape, the close button and a press outside shall close it and give the focus back. Escape shall do so from the moment Settings is opened, also while the dialog is still loading. (US-1, US-2)
- AC-9: At 760 px and narrower, Settings shall be a bottom sheet that lists the categories first. A picked category shall replace the list, with its name as the title and a button named "Back to Settings". (US-3)
- AC-10: When the user goes back on a phone, the focus shall return to the category in the list. (US-3)
- AC-11: About shall show what the About dialog shows, and shall ask the server for the newest version again when it is chosen. (US-4)
- AC-12: When a caller names a category, Settings shall open on it, also on a phone. (US-5)
- AC-13: Until the project's details load, This board shall show the board's loading state. (US-1)
- AC-14: The chosen category and every text shall meet a contrast of 4.5:1 in the four themes, and no page shall scroll sideways at 1440 px or at 390 px. (US-1, US-3)

## Design

The parts are in the plan. The server, the CLI and MCP do not change.

## Verification Plan

### VP-1: Categories (covers AC-1, AC-2, AC-3, AC-4, AC-11, AC-13)
- **Preconditions:** a served scratch board at 1440 px.
- **Expectations:** each category shows its own settings, and each setting still works.
- **Verified when:** the theme, the epics switch and the sprints switch change what they changed before, and the dialog's box is the same in all five categories.

### VP-2: Keyboard and screen reader (covers AC-5, AC-6, AC-7, AC-8, AC-12)
- **Preconditions:** the same board, with no mouse.
- **Expectations:** every category and setting is reached with the keyboard.
- **Verified when:** the roles and ids match, and the focus returns to the control that opened Settings.

### VP-3: Phone and themes (covers AC-9, AC-10, AC-14)
- **Preconditions:** the same board at 390 px, and at 1440 px in the four themes.
- **Expectations:** the list and each category fit.
- **Verified when:** back returns to the category's row, nothing scrolls sideways, and the measured contrast is at least 4.5:1.

## Amendments

- 2026-12-27: At 760 px and narrower the list's rows are plain buttons and the category is no `tabpanel`, so AC-6 applies to the sidebar at wider widths.
- 2026-12-27: Resizing across 760 px keeps the category on screen; a phone's list that is widened shows Appearance, or the category it last showed, which stays on screen when narrowed again.
- 2026-12-27: A Settings dialog that fails to load closes, and the warning reads "Settings did not load. Reload the page and try again."
- 2026-12-27: AC-7 and AC-8 needed two fixes every dialog gets: Tab no longer reaches a control with `tabindex="-1"`, and a press on the scrim no longer takes the focus from the opener.
- 2026-12-27 (review): AC-8's Escape also applies while the dialog's code is loading.
- 2026-12-27 (review): AC-7 moves the focus to the chosen tab when the phone's list widens into the sidebar.
