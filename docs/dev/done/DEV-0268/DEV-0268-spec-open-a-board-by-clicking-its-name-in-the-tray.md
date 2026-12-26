# Open a board by clicking its name in the tray

A click on a running board's name in the tray menu opens the board, as its Open item does. This works on macOS. On Linux and Windows the name only opens its submenu, because those systems report no click on an item that has one.

## Decisions

- **The board's own item runs what Open runs.** `rebuild` in `internal/cli/tray.go` gives one handler to both items, so they probe the board, open the browser and report a failure in the same way.
- **The code does not check the system.** It listens on every system, and only macOS sends the click. The menu clients were read on 2026-12-26:

| System | What a click on a name with a submenu does | Source |
|---|---|---|
| macOS | Sends the item's action and closes the menu | The ticket's report of a tray log of 2026-12-24, `item 1 chosen`. No released version of the library prints that line, so the walkthrough on a Mac is the proof |
| GNOME with AppIndicator | Expands the submenu, and sends no `clicked` | `PopupSubMenuMenuItem.activate` in GNOME Shell 46 replaces the method that emits `activate`, which the extension's `dbusMenu.js` turns into `clicked` |
| KDE Plasma | Opens the submenu, and sends no `clicked` | `QMenu::mouseReleaseEvent` in Qt triggers an action only when it has no menu |
| GTK panels (libdbusmenu) | Opens the submenu, and sends no `clicked` | `menu_pressed_cb` in `libdbusmenu-gtk/client.c` |
| Windows | Opens the submenu, and sends no command message | Microsoft's About Menus page, Command Items and Items that Open Submenus |

## User Stories

**US-1. As a person with boards running on macOS**, _I want to click a board's name_, **so that** _the board opens without a trip through the submenu_. Where: this ticket.

## Acceptance Criteria

- AC-1: When the system reports a click on a running board's name, the tray shall open the board's address in the browser. (US-1)
- AC-2: If the board no longer answers when its name is clicked, then the tray shall remove it from the menu, open no browser, and show the notification "<name> is not running". (US-1)
- AC-3: If the browser cannot be opened, then the tray shall show the notification "Could not open a browser". (US-1)
- AC-4: The submenu of a running board shall keep Open, Copy link and Stop, in that order. (US-1)
- AC-5: When the name of a board under Not running is clicked, the tray shall do nothing. (US-1)

## Verification Plan

### VP-1: Click a name (covers AC-1 to AC-5)

- **Preconditions:** a tray with its own `XDG_CONFIG_HOME`, one running board, one board under Not running, and a stand-in for the browser that records the address.
- **Expectations:** a `clicked` event sent to each item over D-Bus, the message a panel sends, does what the criteria say.
- **Verified when:** the stand-in's record, the menu's layout and the notifications match the criteria. A real click on macOS is the user's step.

## Amendments

- 2026-12-26, whole-ticket review: the macOS row of the table names the Mac walkthrough as the proof of the click. The `diskette tray` help mentions the click.
