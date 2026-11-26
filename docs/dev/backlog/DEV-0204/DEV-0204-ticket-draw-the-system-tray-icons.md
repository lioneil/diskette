---
title: Draw the system tray icons
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
parent: DEV-0069
created: 2026-11-26T19:44:39+08:00
updated: 2026-11-26T19:45:04+08:00
sprint: SPRINT-0007
rank: 21402
---

### Summary

Draw Diskette's system tray icon from the mark the user approves in DEV-0203, in the sizes and formats Linux, macOS and Windows expect, so a tray app for the boards a machine serves (DEV-0157) and the release archives have them ready. The user wants the branding in place before the repository goes public. Nothing runs in a tray yet, so no behaviour changes.

### Impact

- A tray icon is drawn at 16 to 32 px, where the full mark's detail blurs, so it needs its own simplified one-color drawing, aligned to the pixel grid.
- macOS tints menu bar icons itself when they are template images, while the Windows taskbar shows an icon as drawn, so the formats differ per system.

### Approach

- Simplify the approved mark to one color and one silhouette that stays readable at 16 px, and align it to the pixel grid at 16, 22, 24 and 32 px.
- macOS: template images, black with alpha, named for the system's tinting:

  ```
  trayTemplate.png       16 px
  trayTemplate@2x.png    32 px
  ```

- Windows: one `.ico` per taskbar theme, each with 16, 20, 24 and 32 px images:

  ```
  tray-light.ico
  tray-dark.ico
  ```

- Linux: a one-color `tray.svg` for trays that take SVG, and PNGs for those that do not:

  ```
  tray-22.png
  tray-24.png
  tray-48.png
  ```

- Keep the files in `assets/tray/` at the repository root, beside the logo's `assets/brand/`.
- A static mockup page shows each icon at 1x and 2x on light and dark menu bars, taskbars and panels, for the user's approval before the files are final.

### Done when

- [ ] The user approves the tray icon from the mockup page.
- [ ] `assets/tray/` holds the macOS, Windows and Linux files listed above, each at the sizes listed.
- [ ] Each icon is readable at 16 px on a light and a dark menu bar or taskbar, checked on the mockup page at 1x and 2x.
- [ ] The macOS template images hold only black and alpha, so the menu bar tints them in both themes.
