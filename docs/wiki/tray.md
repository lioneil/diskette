# System tray

`diskette tray` starts the system tray in the background: one Diskette icon in the Linux panel, the macOS menu bar or the Windows taskbar. Its menu lists each running board with Open, Copy link and Stop, and under Not running the folders served before with Start and Remove. `diskette up` starts the tray once the board answers, unless it is given `--no-tray`, a tray already runs, or the session is a Linux one with no display (`DISPLAY` and `WAYLAND_DISPLAY` both unset, as in an SSH login or CI). A tray that cannot start is a warning, since the board is up.

## How it works

`diskette tray --foreground` runs the tray in its own process until Quit. `diskette tray` and `up` start that command in the background through `startDetached`, as `up` starts `serve`, and write its output to `logs/tray.log` beside the board registry. `diskette tray` returns once the log says the tray is running. When the tray exits before that, the command prints the error from the log and exits with a nonzero code. In a Linux session with no display it prints an error and starts nothing. With `--json` it prints `running` and the path of the log. Trays started at the same moment share the log, so each appends to it, and the command also takes `the tray is already running` in the log as the sign that a tray runs. The tray's working directory is that diskette folder, so a running tray never holds a project folder.

- **One tray per user.** `diskette tray` takes an exclusive lock on `tray.lock` in the diskette folder of the user config folder, the folder `userdb.Path` names. A second tray prints `the tray is already running` and exits 0. `up` checks the same lock first and releases it before it starts the tray, which takes the lock itself.
- **The `boards` and `folders` tables.** `serve` records each board in the `boards` table of the per-user database and each folder it serves in the `folders` table, which keeps the folder after the board stops. The tray reads both tables every 2 seconds and rebuilds the menu with `ResetMenu` only when the rows changed. The library has no hook for a menu opening, so the tray never rebuilds on one.
- **Liveness.** The tray checks the boards and folders once when it starts, through `liveBoards` and the folders' configuration files, so a tray started after a reboot lists no dead board, and on no timer after that. A board stopped from a terminal removes its own row, so it leaves the menu within 2 seconds. Open, a click on the board's name, Copy link and Stop probe their board first, and a board found gone is removed. Stop says nothing about it, and the others show a notification titled "<name> is not running". Start on a folder whose `config.yml` is gone removes the folder and says so in a notification.
- **The menu.** Each running board is a submenu titled with its project name, with Open, Copy link and Stop. Below a separator come a disabled "Not running" item and up to 10 folders served before that no board runs, each a submenu with Start and Remove. Stop all follows the running boards and Start all follows the folders, each only when its list has two or more entries. A separator, the Start at login check item and Quit end the menu. With nothing to list, the menu shows a disabled line that says to run `diskette up` in a project folder. The tooltip counts the running boards.
- **Start.** The Start item calls `startBoard`, the function `up` also uses: a detached `serve` with no flags, its log in `logs/`, and a wait until the board answers. A second click on Start for a folder whose Start still runs does nothing. Remove deletes the folder's row from the `folders` table, and the command diskette forget does the same from a terminal.
- **Start all and Stop all.** Start all runs each listed folder's Start in turn: first the projects that set `serve.port`, then the others, each by name and then by path. A board with no `serve.port` takes the first free port from 7700, so it could otherwise take a port that another project sets, and a browser keeps a board's theme and settings by address. A second click while it runs does nothing, a folder removed or started meanwhile is skipped, and Stop all ends it after the board it is starting, then stops that one too. A board that never answers holds up the next one for 10 seconds. Stop all runs every board's Stop at the same time. The command `diskette up --all` starts the folders in the same order, with no limit of 10, though at most 20 boards with no `serve.port` can run at once, since each looks for a port from 7700 to 7719. It removes a folder that no longer holds a project from the list. `diskette down --all` stops every board.
- **Failures.** A failed Start, Stop, Remove, Copy link or Open shows a desktop notification from the app `Diskette`, titled with what failed ("Could not start <name>", "Could not remove <name>"). The body is the reason and then the hint, each as a sentence, since GNOME shows a body as one run of text.
- **Clicks.** A left click opens the menu on every system, so the tray sets no tap handler. On macOS a click on a running board's name opens the board, as Open does. The menus of GNOME, KDE and GTK panels and of Windows report no click on an item that has a submenu, so there the click only opens the submenu. The name of a board under Not running does nothing. After a handler finishes, the loop reads the rows again at once. The listeners of the old items stop when the menu is rebuilt, and when the library closes a removed item's channel.

## Restarting after an upgrade

The tray restarts itself when the file it was started from is replaced, whether by `diskette self-update`, `install.sh`, `install.ps1` or `make install`.

- **The file check.** At startup the tray keeps the identity, size, modification time and mode of its program file, and each 2-second refresh compares them with the file at that path. A missing file means a replacement is under way, so the tray looks again at the next refresh. The mode is compared because an install can finish by making the file executable, which changes neither the size nor the modification time.
- **The identity at startup.** On Windows `os.Stat` keeps only the path, and `os.SameFile` reads the identity on its first call. The tray makes that call when it starts, since a first call after a replacement would read the new file.
- **The trial run.** Before it quits, the tray runs `diskette tray --help` with the new file and requires exit code 0 and the words `diskette tray` in the output. The same output tells whether the new program has `--foreground`. The output is read because release 0.1.0 has no tray and prints its general help with exit code 0. A file that runs and fails is refused too: the tray keeps running and tries it again only after it changes. A file that cannot be started, or does not finish within 5 seconds, is tried again at the next refresh. While a menu action such as Start or Stop is still running, the tray waits for it, so a failed one still shows its notification.
- **The lock.** The tray releases `tray.lock` before it starts the new tray, which takes the lock itself. When the start fails, the tray takes the lock back, writes the reason to its log and goes on. When it cannot take the lock back, because another tray holds it or the attempt fails, it quits.
- **A new process.** The tray starts the new one through `startDetached` and quits, on every system. It passes `--foreground` when the new program has the flag, which release 0.2.0 does not. Running the new program in the same process would keep the boards the tray started as children that nothing waits for, so each would stay as a dead entry after it stops.

## Start at login

The menu's Start at login item is a check item, and the flag `--login` does the same from a terminal:

```
diskette tray --login on
diskette tray --login off
```

It writes or removes one login entry that runs the tray. Ticking or unticking starts no tray and loads nothing, so the entry takes effect at the next login. The entry is the only state: the item is ticked when the entry exists, and nothing else records it.

- **Linux.** `$XDG_CONFIG_HOME/autostart/diskette.desktop`, or `~/.config/autostart/diskette.desktop`, with `Exec="<binary>" tray --foreground`, `Icon=diskette`, `Terminal=false`, `NoDisplay=true` and `X-GNOME-Autostart-enabled=true`.
- **macOS.** `~/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist`, with the label `io.github.lioneil.diskette.tray`, the binary, `tray` and `--foreground` as its arguments, `RunAtLoad` set, and `LimitLoadToSessionType` set to `Aqua`. Its output goes to `logs/tray.log` beside the board registry.
- **Windows.** The string value `Diskette` under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, holding `"<binary>" tray --foreground`.

The entry passes `--foreground` so that the system starts one process and keeps track of it. An entry from release 0.2.0 has no flag and keeps working: it starts the tray in the background and exits, and the tray stays, because it has a session of its own.

The entry names the binary that ticked it, by the absolute path `os.Executable` returned. After the binary moves, untick the item and tick it again to write the new path. On Linux, switching the entry off in GNOME's Startup Applications sets `X-GNOME-Autostart-enabled=false`, which unticks the item. On Windows, switching Diskette off on Task Manager's Startup apps page keeps the `Run` value and writes a value of the same name under `HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run`, which unticks the item; ticking it again removes that value. On macOS 13 and later, switching Diskette off under System Settings, General, Login Items, Allow in the Background keeps the LaunchAgent file, so the item stays ticked; untick it in the menu as well. A failed toggle shows a notification, `Could not turn on Start at login` or `Could not turn off Start at login`, with a hint that names the folder or key that could not be written.

The uninstall steps remove the entry: the script `install.sh` with the flag `--uninstall`, the script `install.ps1` with the variable `DISKETTE_UNINSTALL` set to 1, and the target `uninstall` of the `Makefile`, which removes the autostart file on Linux and the LaunchAgent on macOS. The target leaves the entry alone when `DESTDIR` is set, since a packaging run holds no login entry.

## Linux

The panel needs a tray host: a program on the session bus that owns `org.kde.StatusNotifierWatcher`. GNOME has none, so it needs the AppIndicator extension. With no host the tray prints the warning `no system tray is available`, with its hint, and goes on, because the library registers the icon when a host appears. With no session bus the library never shows an icon, so the tray prints an error and exits.

`make install` and `install.sh` write a desktop file, `~/.local/share/applications/diskette.desktop`, whose `Exec` runs `diskette tray`, so a search of the desktop's apps finds Diskette. They also copy the app icons to `hicolor` at 48, 128 and 256 px and as an SVG, under `~/.local/share/icons`. The launchers of all three systems pass no `--foreground`, because the install scripts also install release 0.2.0. The tray sends the panel the hand-drawn mark at 16, 22, 24, 32 and 48 px, and the host picks the size it shows, so a 16 px panel draws the 16 px icon with no scaling.

Copy link uses `wl-copy`, `xclip` or `xsel`. Without one, the notification says to install one.

## macOS

The menu bar icon is a template image, `trayTemplate@2x.png`, which the menu bar tints for a light or dark bar.

`install.sh` writes `~/Applications/Diskette.app`. Its executable is a two-line shell script that runs `diskette tray`, and its `Info.plist` sets `LSUIElement`, so the script shows no Dock icon while it runs. The tray it starts is a process of its own, outside the bundle and with no `Info.plist`, like the one `up` starts. The fork sets the accessory activation policy at launch, which keeps the tray out of the Dock.

The macOS backend calls Cocoa from Go through `github.com/ebitengine/purego`, which loads AppKit when the tray starts, so it needs no cgo and a Linux machine can build it.

## Windows

`install.ps1` writes a Start menu shortcut, `Diskette.lnk`, that runs `diskette.exe tray`. Its window opens minimized, which hides the console a Start menu launch gives the command. The console closes when the command has started the tray.

A tray run with `--foreground` calls `FreeConsole` once its messages are printed, so it holds no console afterwards. It then makes the process per-monitor DPI aware, since Windows reports the small-icon size as 16 to a process that is not, and the icon would be stretched at 125% and 150%. The tray icon is `tray-light.ico` or `tray-dark.ico`, chosen by the `SystemUsesLightTheme` value of the user's `Personalize` registry key, which sets the taskbar's color. The tray reads it again every 2 seconds and changes the icon when the taskbar changes theme. The fork's first fix loads the icon at the small-icon size of the system (`SM_CXSMICON` by `SM_CYSMICON`).

## The fork

The tray draws with `fyne.io/systray` v1.12.2, which needs five fixes and one port here. On Windows the tray icon has to load at the small-icon size of the system. On macOS the activation policy has to be the accessory one, since a tray outside an app bundle has no `LSUIElement` key and macOS would show a Dock icon for it. On Linux a tray with no tap handler leaves `Activate` and `SecondaryActivate` out of the item's introspection, so GNOME opens the menu on the first left click. On Linux the library sends the panel one pixmap, which a 16 px panel scales into a smear, so `SetIcons` sends one pixmap for each image it is given and the host picks the size. On Linux the library also took the low byte of each 16-bit premultiplied color, which turned every partly transparent pixel into colored noise, so it now converts each pixel to non-premultiplied 8-bit color. Each fix is small and is on its own branch of the fork, for an upstream pull request.

The port replaces the Objective-C of the macOS backend (`systray_darwin.m`, built with cgo) with Go, in `systray_objc_darwin.go`. It lets a Linux runner build the macOS binaries, since the terms of Apple's SDK allow the Cocoa headers on Apple computers only. A later upstream change to `systray_darwin.m` has to be ported by hand.

`github.com/lioneil/systray` is the fork, with a branch for each fix, `fix-windows-small-icon`, `fix-macos-accessory-policy`, `fix-menu-only-activation`, `fix-linux-icon-sizes` and `fix-nonpremultiplied-icon`, and the branch `diskette` that holds them all and the port. The tag `v1.12.3-diskette.5` is the commit `go.mod` names:

```
replace fyne.io/systray => github.com/lioneil/systray v1.12.3-diskette.5
```

The fork keeps the module path `fyne.io/systray`, which Go requires of a replacement. The `replace` goes once upstream releases the fixes and a macOS backend without cgo: change the `fyne.io/systray` requirement to that release and delete the line.
