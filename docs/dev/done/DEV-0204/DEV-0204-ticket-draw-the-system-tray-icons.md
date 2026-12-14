---
title: Draw the tray icons and add make install
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
parent: DEV-0069
created: 2026-11-26T19:44:39+08:00
updated: 2026-12-14T15:40:25+08:00
rank: 21402
links: {blocks: [DEV-0230]}
sprint: SPRINT-0009
resolved: 2026-12-14T15:40:25+08:00
---

### Summary

Add Diskette's system tray icons and app icons, drawn from the approved mark, in the sizes and formats Linux, macOS and Windows expect, so the tray app (DEV-0157) and the release archives have them ready. Add `make install` and `make uninstall`, so one command installs a build from source on the user's PATH. The user wants the branding in place before the repository goes public. Nothing runs in a tray yet.

### Impact

- A tray icon is drawn at 16 to 32 px, where the full mark's detail blurs, so it needs its own simplified one-color drawing, aligned to the pixel grid.
- macOS tints menu bar icons itself when they are template images, while the Windows taskbar shows an icon as drawn, so the formats differ per system.
- The README tells a user to put the built binary on their PATH by hand.

### Approach

- The tray icon is one color and one silhouette drawn from the mark's outline, readable at 16 px and aligned to the pixel grid at 16, 22, 24 and 32 px. If the user brings drawings of their own, those replace it.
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

- App icons for the Linux app launcher, the full-color mark on its cream disk as `favicon.ico` draws it:

  ```
  diskette.svg
  diskette-48.png
  diskette-128.png
  diskette-256.png
  ```

- Keep the tray files in `assets/tray/` and the app icons in `assets/app/`, at the repository root, where the tray code can embed them and `make install` can copy them.
- A static check page shows each tray icon at 1x and 2x on light and dark menu bars, taskbars and panels, and each app icon on a light and a dark launcher, so the user can confirm them before the commit.
- `make install` builds the release binary and copies it to `$(DESTDIR)$(BINDIR)/diskette`. `PREFIX` defaults to `~/.local` and `BINDIR` to `$(PREFIX)/bin`, which Ubuntu puts on PATH by default; each is set on the command line, following the GNU convention:

  ```
  make install
  make install BINDIR="$HOME/.diskette"
  make uninstall
  ```

- For every user of the machine, the binary is built as the user and copied with `sudo`, so no build runs as root:

  ```
  make release
  sudo install -m 755 diskette /usr/local/bin/diskette
  ```

- `make install` prints a hint naming the folder when `BINDIR` is not on PATH, as on macOS, where `~/.local/bin` is not on it by default. `make uninstall` removes the binary it installed.
- `~/.diskette` is left out as the default: `.diskette/` is each project's folder, and `config.Find` in `internal/config/config.go` walks up from the working folder looking for `.diskette/config.yml`, so a user config there would make every folder under home a project.
- The README's Getting started section runs `make install` in place of putting the binary on the PATH by hand.

### Done when

- [x] The user confirms the tray icons and app icons on the check page.
- [x] `assets/tray/` holds the macOS, Windows and Linux files listed above, each at the sizes listed, and `assets/app/` holds the app icons.
- [x] Each tray icon is readable at 16 px on a light and a dark menu bar or taskbar, checked on the check page at 1x and 2x.
- [x] The macOS template images hold only black and alpha, so the menu bar tints them in both themes.
- [x] `make install` puts a working `diskette` in `~/.local/bin`, `BINDIR` and `PREFIX` move it, `DESTDIR` stages it, and `make uninstall` removes it.
- [x] The README's Getting started section uses `make install`.
