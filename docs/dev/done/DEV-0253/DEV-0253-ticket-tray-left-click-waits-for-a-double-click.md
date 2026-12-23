---
title: Tray left click waits for a double click
type: bug
priority: Medium
reporter: lioneil
labels: [linux]
points: 1
sprint: SPRINT-0010
created: 2026-12-16T19:30:05+08:00
updated: 2026-12-16T20:15:58+08:00
resolved: 2026-12-16T20:15:58+08:00
rank: 234496
---

### Description

On GNOME, a left click on the Diskette tray icon opens the menu after a noticeable delay, while a right click opens it at once. The user noticed it while verifying DEV-0231. The GNOME AppIndicator extension (`indicatorStatusIcon.js`, `vfunc_button_press_event` and `_waitForDoubleClick`) holds a left click for the desktop's double-click time before it toggles the menu whenever the item supports activation, so a double click can call `Activate` instead. It decides that from the item's D-Bus introspection (`appIndicator.js`, `this.supportsActivation = !!interfaceInfo.lookup_method('Activate')`) and ignores `ItemIsMenu`. The tray library fork `github.com/lioneil/systray v1.12.3-diskette.1` exports the generated `notifier.IntrospectDataStatusNotifierItem`, which lists `Activate` and `SecondaryActivate`, for every tray (`systray_unix.go`, the `conn.Export` of the item's `introspect.Node`), even when `ItemIsMenu` is true because no tap handler is set, as in diskette's tray.

### Steps to reproduce

1. On Ubuntu GNOME with the AppIndicator extension, start the tray with a scratch config folder:

   ```bash
   env XDG_CONFIG_HOME=/tmp/click/config diskette tray
   ```

2. Left click the Diskette icon in the panel, then right click it.
3. Read the item's introspection, with the item's bus name from the watcher's `RegisteredStatusNotifierItems`:

   ```bash
   gdbus call --session --dest org.kde.StatusNotifierWatcher --object-path /StatusNotifierWatcher --method org.freedesktop.DBus.Properties.Get org.kde.StatusNotifierWatcher RegisteredStatusNotifierItems
   gdbus call --session --dest <bus name> --object-path /StatusNotifierItem --method org.freedesktop.DBus.Introspectable.Introspect
   ```

### Current result

The left click opens the menu after the double-click time (`gsettings get org.gnome.desktop.peripherals.mouse double-click` prints `400`, so 400 ms); the right click opens it at once. The introspection lists `<method name="Activate">` and `<method name="SecondaryActivate">`, and the property `ItemIsMenu` reads `true`.

### Expected result

A left click opens the menu on the press, as a right click does. When no tap handler is set, the fork leaves `Activate` and `SecondaryActivate` out of the item's introspection, so the extension sets `supportsActivation` to false and toggles the menu at once. KDE Plasma reads `ItemIsMenu` and keeps opening the menu on a left click. The fix ships as a new fork tag, `v1.12.3-diskette.2` on `lioneil/systray`, and a `go.mod` bump; no pull request goes to `fyne-io/systray` without the user's review.

### Additional information

- Feature: DEV-0230 (the tray and the fork of the tray library).
- Environment: Ubuntu GNOME on X11 with the `ubuntu-appindicators@ubuntu.com` extension, diskette at `feature/DEV-0231-start-tray-at-login` (ed11d329). Tailscale's tray shows the same introspection and `ItemIsMenu = true`, so other trays built on the library behave the same.
- Severity: every GNOME user, on every left click, 400 ms by default. Workaround: right click the icon.
- Logs / screenshots: N/A
