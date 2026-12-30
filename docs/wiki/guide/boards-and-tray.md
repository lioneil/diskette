---
publish: true
---

# Boards and the system tray

A board is the web page Diskette serves for one project. You can run it in a terminal or in the background, and the system tray lists the boards on your machine.

## Serve in a terminal

Run this in the project folder:

```bash
diskette serve
```

The board stays up until you press Ctrl+C. If the project already has a running board, the command prints its address and starts no second one.

| Flag | What it does |
|---|---|
| `--open` | Open the board in your browser |
| `--port N` | Listen on this port only. `0` takes any free port |
| `--host ADDRESS` | Listen on another address |
| `--http` | Listen on every address and let other devices change tickets and wiki pages |
| `--allow-writes` | With `--host`, let other devices change tickets and wiki pages |

## Ports

Without `--port`, a board starts at port 7700. If that port is in use, it takes the next free one, up to 7719, and says which port it took. With `--port`, Diskette uses that port or fails.

A browser remembers a board's theme and settings by its address. To give a project the same address each time, set its first port in `.diskette/config.yml`:

```yaml
serve:
  port: 7800
```

## Run in the background

```bash
diskette up
```

```
serving shop at http://localhost:7700
log: /home/ada/.config/diskette/logs/DEV-1c5b79ac.log
```

`up` returns once the board answers. The log file starts empty at each start. `up` takes the same flags as `serve`, and `--no-tray` starts the board without the tray.

List the running boards from any folder:

```bash
diskette boards
```

```
NAME  KEY  URL                    PID      STARTED   FOLDER
shop  DEV  http://localhost:7700  3926384  just now  /home/ada/shop
```

Add `--all` to include the projects you served before:

```bash
diskette boards --all
```

```
NAME  KEY  URL  PID  STARTED      FOLDER
shop  DEV  -    -    not running  /home/ada/shop
```

Start all of those with one command:

```bash
diskette up --all
```

Projects that set `serve.port` start first, so that another board does not take their port.

## Stop a board

In the project folder:

```bash
diskette down
```

```
stopped shop at http://localhost:7700
```

From anywhere else, name a port or a folder:

```bash
diskette down 7700
```

```bash
diskette down ~/shop
```

To stop every board:

```bash
diskette down --all
```

`down` also stops a board that runs in another terminal with `serve`. A board that has not stopped after 5 seconds is killed.

## Forget a project

`forget` removes a project from the list of folders served before. Your files stay where they are. Stop the board first, then run this in the project folder:

```bash
diskette forget
```

Or name the folder:

```bash
diskette forget ~/shop
```

## The system tray

`diskette up` starts one tray icon for your user. You can also start it yourself. The tray runs in the background, so you can close the terminal:

```bash
diskette tray
```

To keep the tray in the terminal until you choose Quit:

```bash
diskette tray --foreground
```

The menu has these items:

- Each running board, with Open, Copy link and Stop. On macOS, you can also click the board's name to open it.
- Under Not running, up to 10 projects served before, each with Start and Remove.
- Stop all and Start all, when there are two or more to act on.
- Start at login and Quit.

On Linux, `up` does not start the tray in a session with no display, such as a plain SSH login. The panel on Linux needs tray support. GNOME needs the AppIndicator extension. Copy link needs `wl-copy`, `xclip` or `xsel`. The tray writes its log to `logs/tray.log` in [Diskette's user folder](installation.md#uninstall) when it runs in the background.

## Start at login

Select Start at login in the tray menu, or run:

```bash
diskette tray --login on
```

To turn it off:

```bash
diskette tray --login off
```

This takes effect at your next login. The login entry starts the tray. It starts no boards, so use Start all in the menu after you log in.

The entry holds the full path of the program. If you move the program, turn Start at login off and on again.

## Share a board on your network

> [!WARNING]
> **Do not host the board on the internet.** Diskette has no login. Anyone who can reach the board can read every ticket and wiki page. They may also be able to change tickets under your name, and to edit and delete wiki pages. Share it only on a network you trust, such as your home or office network or a private VPN.

By default only your machine can open a board. A team does not need a shared one, because each member can run a board from their own clone.

To let other devices read the board:

```bash
diskette serve --host 0.0.0.0
```

The command prints an address to open on the other device, and this warning:

```
warning: the board has no login, and anyone on your network can read every ticket and wiki page
```

To let them change tickets and wiki pages as well:

```bash
diskette serve --http
```

A second warning then names the handle their ticket changes are recorded under:

```
warning: devices on your network can edit tickets as ada, and edit and delete wiki pages
```

Other devices must use the machine's IP address or hostname. The board refuses other names. The same flags work with `diskette up`, except together with `--all`. Stop a board that is already running before you start it with other flags.
