---
publish: true
---

# Troubleshooting

Each heading is a message as Diskette or your shell prints it. Codes, paths, ports and names will differ on your machine.

A terminal shows an `ERROR` or `WARN` label in place of the `error:` and `warning:` prefixes below. With `--json`, an error is printed as JSON.

## diskette: command not found

The folder that holds the program is not on your `PATH`. Add it in your shell's startup file and open a new terminal:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

See [Installation](installation.md) for the folder on each system.

## not a diskette project (run diskette init)

Neither the current folder nor any folder above it has a `.diskette/config.yml`. Change to your project folder, or name it with `-C`:

```bash
diskette -C ~/shop list
```

For a new project, run `diskette init`.

## this folder is already a diskette project

`init` ran here before. There is nothing to set up again.

## invalid key "blog"

```
error: invalid key "blog"
hint: use 2 to 10 capital letters or digits, starting with a letter, such as DEV
```

Pass the key in capital letters:

```bash
diskette init --key BLOG
```

## expected 1 argument(s), got 4

```
error: expected 1 argument(s), got 4
hint: usage: diskette new "Title" [flags]
```

The title has spaces and no quotes, so the shell passed each word on its own. Quote it:

```bash
diskette new "Fix the login form"
```

## no ticket DEV-9

```
error: no ticket DEV-9
hint: run diskette list --all to see every code
```

Type the whole code, with its zeros, such as `DEV-0009`. An archived ticket shows only with `--all`:

```bash
diskette list --all
```

## column "doing" is not valid

```
error: column "doing" is not valid
hint: did you mean done?
```

Use a column of the project. The default ones are `backlog`, `todo`, `in-progress`, `review`, `done` and `archived`. The hint is the closest spelling, so check that it is the column you want.

## ada-lovelace is not on the team

```
error: ada-lovelace is not on the team
hint: run diskette team list
```

`-a` takes a handle. A full name does not work. List the handles:

```bash
diskette team list
```

## you are not on the team, so no ticket can be assigned to you

```
grace (Grace), from your git user
warning: you are not on the team, so no ticket can be assigned to you
hint: run diskette team add grace --name "Grace"
```

Your git user matches nobody in `.diskette/team.yml`, which is usual in a fresh clone of someone else's project. Run the command in the hint, then commit `.diskette/team.yml`. If you are already on the team under another handle, select it:

```bash
diskette whoami ada
```

## BLO-0001 is not reserved on origin (could not reach origin)

```
warning: BLO-0001 is not reserved on origin (could not reach origin); diskette doctor finds a clash after a merge
```

The ticket was created, but Diskette could not reserve its code on the git remote. Check your connection and the remote's address. After you merge a teammate's work, look for two tickets with one code:

```bash
diskette doctor
```

```bash
diskette doctor --fix
```

A project that needs no reservation can set this in `.diskette/config.yml`:

```yaml
sequence:
  remote: "off"
```

See [Teams](teams.md).

## listen tcp 127.0.0.1:7800: bind: address already in use

```
error: listen tcp 127.0.0.1:7800: bind: address already in use
hint: run diskette up --port N with a free port
```

You asked for this port with `--port`, and another program holds it. It may be another board:

```bash
diskette boards
```

Stop that board, pick another port, or leave out `--port` so that Diskette finds a free one.

## No board is being served for port 7999

```
error: No board is being served for port 7999
hint: run diskette boards
```

`down` found no board on that port or for that folder. Run `diskette boards` to see the ports and folders in use.

## this folder is not in a diskette project

```
error: this folder is not in a diskette project
hint: run diskette down --all, or diskette down with a port or folder
```

`down` and `forget` without an argument act on the current project. Change to the project folder, or name a port or folder. For `forget`, the hint is to name a folder, or to run `diskette boards --all` to list them.

## shop is running at http://localhost:7700

```
error: shop is running at http://localhost:7700
hint: stop it first: diskette down /home/ada/shop
```

`forget` refuses a project whose board is running. Run the command in the hint, then `forget` again.

## this diskette was built from source

```
error: this diskette was built from source
hint: run git pull and make build in its repository
```

`self-update` only replaces a released program. `make build` leaves the new program in the cloned folder. To update the installed one, run these in that folder:

```bash
git pull
```

```bash
make install
```

## no system tray is available

```
warning: no system tray is available
hint: on GNOME, install the AppIndicator extension
```

The desktop panel has no tray support. Install the extension on GNOME. The icon appears once the panel supports it. Your boards run either way. See [Boards and the system tray](boards-and-tray.md).
