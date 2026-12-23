---
title: Tray icon blurs on a 16 px Linux panel
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 5
created: 2026-12-19T02:42:12+08:00
updated: 2026-12-19T05:42:15+08:00
sprint: SPRINT-0010
resolved: 2026-12-19T05:42:15+08:00
rank: 239616
---

### Description

The tray icon looks soft and heavy on a 16 px GNOME panel beside Slack's. On Linux the tray hands the panel one pixmap, the embedded `tray-22.png` (`setTrayIcon` in `internal/cli/tray.go`), and the panel shrinks it to 16 px, so every 1 px detail of the 22 px drawing is smeared into gray. The crisp 16 px drawing in `assets/tray/source/tray-16.svg` is never used on Linux. DEV-0230's amendment of 2026-12-16 recorded the cause: a StatusNotifierItem host reports no size, and the library sends one pixmap (`SetIcon` in `systray_unix.go` of the fork).

Slack's icon has a 1 px rim darker than the panel around every shape, which keeps its 2 px strokes crisp on any panel. The Diskette icon has none, and its cream fill disappears on a light panel.

Requested by the user on 2026-12-19, with screenshots of the panel beside Slack's icon.

### Steps to reproduce

1. On Ubuntu with GNOME and the AppIndicator extension, run the tray:

   ```
   diskette tray
   ```

2. Take a screenshot of the panel and zoom into the Diskette icon.

### Current result

The icon is 16 by 16 px on the panel. Its 1 px lines read at 25 to 60 percent of the fill, and its edge has a 1 px fringe lighter than the panel. Measured on a `#131313` panel:

```
Diskette today:  fill #f2e9cf, lines #757575 and #595959, edge fringe #3c3c3c
Slack:           strokes 2 px #ffffff with a 1 px edge near 58 percent, rim #0e0e0e to #101010
```

### Expected result

The tray icon and the notification icon are Diskette's hand-drawn mark (`docs/assets/branding/diskette-mark-dark.svg`), drawn for each size the panel asks for, so a 16 px panel shows it with no gray smear. The user picked these in the mockup at `mockup/index.html`, relative to this ticket's folder, on 2026-12-19:

- Colors: a black outline on a cream fill (`#f2e9cf`), the fill reaching under the middle of the stroke and closing the mark's open top left corner.
- Label: the seven rainbow bands become one white label.
- Stroke weight: half a pixel heavier than the mark as drawn, about 1 px at 16 px, as Slack's outline is.
- Extra rim: none, since the black outline keeps the icon readable on a dark panel, a light panel and a light notification card.
- Notification icon: the tray icon. The tray's notifications show the 16 px tray icon, so the new art changes both. GNOME 46 draws a notification's app icon in grayscale, so its header shows the floppy in gray.

The macOS template becomes the mark's outline and label in black, as the mockup says. The Windows icons are unchanged: the mockup did not show them.

### Additional information

- Feature: DEV-0204 (Draw the system tray icons), DEV-0230 (Show running boards in a system tray).
- Environment: Ubuntu, GNOME with the AppIndicator extension, a 16 px panel, the tray from `main` at 294039b0.
- Severity: Low. The icon works; it looks soft beside other apps' icons.
- Fix direction: send every drawn size in `IconPixmap` so the host picks the one for its panel, a change to the fork, or hand the 16 px drawing where the panel is 16 px.
- Logs / screenshots: the user's panel screenshots of 2026-12-19, measured in the mockup.
