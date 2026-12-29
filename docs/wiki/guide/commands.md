---
publish: true
---

# Commands

Every command of `diskette` with the text its `--help` flag prints, generated from that text by `go run ./scripts/commandpage`.

## Global flags

Every command takes these flags.

```text
  -C, --dir dir    run as if started in dir
  -h, --help       show help
      --json       print JSON
      --no-color   print without color, as NO_COLOR=1 does
```

## diskette attach

```text
Copies FILE into the images folder of the ticket and prints the Markdown that shows it in the ticket file. A comment needs another path, which --json prints as comment_markdown.

The words between the brackets of that Markdown describe the image, and the board shows them under it. A new image has none.

FILE is a PNG, JPEG, GIF, WebP or SVG image of up to 10 MB.

Usage:
  diskette attach CODE FILE [flags]

Examples:
  diskette attach DEV-0001 ~/Pictures/login.png
```

## diskette boards

```text
Lists the boards started by diskette serve or diskette up, from any folder. A board that is gone is dropped from the list. A board that is running but did not answer in time shows not answering where its start time would be, and has the status not answering in JSON. With --all it also lists the folders served before that no board runs, the ones the tray offers to start, with not running where the start time would be.

Usage:
  diskette boards [flags]

Examples:
  diskette boards
  diskette boards --all

Flags:
      --all   also list the folders served before that no board runs
```

## diskette check

```text
Find problems in the ticket files and exit 1 when there is any

Usage:
  diskette check [flags]

Examples:
  diskette check
```

## diskette comment

```text
Writes the comment as a file in the ticket's comments folder, by the handle diskette whoami prints. Text of - reads the comment from stdin.

Usage:
  diskette comment CODE "text" [flags]
  diskette comment [command]

Examples:
  diskette comment DEV-0001 "Fixed the login form"
  git log -1 --format=%B | diskette comment DEV-0001 -

Available Commands:
  delete      Remove your comment
  edit        Change the text of your comment

Use "diskette comment [command] --help" for more information about a command.
```

### diskette comment delete

```text
Removes the comment's file after asking. Only its author, by the handle diskette whoami prints, can delete it.

Usage:
  diskette comment delete CODE ID [flags]

Examples:
  diskette comment delete DEV-0001 20261225-133923-sam
  diskette comment delete DEV-0001 20261225-133923-sam --yes

Flags:
      --yes   skip the confirmation
```

### diskette comment edit

```text
Replaces the text of a comment and records when. Only its author, by the handle diskette whoami prints, can edit it. Text of - reads the new text from stdin.

Usage:
  diskette comment edit CODE ID "text" [flags]

Examples:
  diskette comment edit DEV-0001 20261225-133923-sam "Fixed the login and signup forms"
  git log -1 --format=%B | diskette comment edit DEV-0001 20261225-133923-sam -
```

## diskette completion

```text
Generate the autocompletion script for diskette for the specified shell.
See each sub-command's help for details on how to use the generated script.

Usage:
  diskette completion [command]

Available Commands:
  bash        Generate the autocompletion script for bash
  fish        Generate the autocompletion script for fish
  powershell  Generate the autocompletion script for powershell
  zsh         Generate the autocompletion script for zsh

Use "diskette completion [command] --help" for more information about a command.
```

### diskette completion bash

```text
Generate the autocompletion script for the bash shell.

This script depends on the 'bash-completion' package.
If it is not installed already, you can install it via your OS's package manager.

To load completions in your current shell session:

	source <(diskette completion bash)

To load completions for every new session, execute once:

#### Linux:

	diskette completion bash > /etc/bash_completion.d/diskette

#### macOS:

	diskette completion bash > $(brew --prefix)/etc/bash_completion.d/diskette

You will need to start a new shell for this setup to take effect.

Usage:
  diskette completion bash

Flags:
      --no-descriptions   disable completion descriptions
```

### diskette completion fish

```text
Generate the autocompletion script for the fish shell.

To load completions in your current shell session:

	diskette completion fish | source

To load completions for every new session, execute once:

	diskette completion fish > ~/.config/fish/completions/diskette.fish

You will need to start a new shell for this setup to take effect.

Usage:
  diskette completion fish [flags]

Flags:
      --no-descriptions   disable completion descriptions
```

### diskette completion powershell

```text
Generate the autocompletion script for powershell.

To load completions in your current shell session:

	diskette completion powershell | Out-String | Invoke-Expression

To load completions for every new session, add the output of the above command
to your powershell profile.

Usage:
  diskette completion powershell [flags]

Flags:
      --no-descriptions   disable completion descriptions
```

### diskette completion zsh

```text
Generate the autocompletion script for the zsh shell.

If shell completion is not already enabled in your environment you will need
to enable it.  You can execute the following once:

	echo "autoload -U compinit; compinit" >> ~/.zshrc

To load completions in your current shell session:

	source <(diskette completion zsh)

To load completions for every new session, execute once:

#### Linux:

	diskette completion zsh > "${fpath[1]}/_diskette"

#### macOS:

	diskette completion zsh > $(brew --prefix)/share/zsh/site-functions/_diskette

You will need to start a new shell for this setup to take effect.

Usage:
  diskette completion zsh [flags]

Flags:
      --no-descriptions   disable completion descriptions
```

## diskette delete

```text
Archive a ticket, or remove its folder and history with --hard

Usage:
  diskette delete CODE [flags]

Examples:
  diskette delete DEV-0001
  diskette delete DEV-0001 --hard

Flags:
      --hard   remove the ticket folder and its history instead of archiving
      --yes    skip the confirmation
```

## diskette doc

```text
Writes <CODE>-<KIND>-<slug>.md beside the ticket file and prints its path, or prints the path of the ticket's existing document of that kind.

A spec or a plan is written from a skeleton (a bug's plan from the bugfix one) under the ticket's title; any other kind is written with its title only. A project overrides a skeleton with .diskette/templates/docs/spec.md, plan.md or plan-bug.md.

Usage:
  diskette doc CODE KIND [flags]

Examples:
  diskette doc DEV-0001 spec
  diskette doc DEV-0001 plan
```

## diskette doctor

```text
Find problems in the ticket files, and repair the ones with one right answer with --fix. --fix also migrates a repository to the one rank order, and separates tickets that share a rank. --fix also sets up the merge driver for .diskette/sequence in this clone. --fix also moves the old lines for local ticket folders from the root .gitignore to the tickets folder's .gitignore.

Usage:
  diskette doctor [flags]

Examples:
  diskette doctor
  diskette doctor --fix

Flags:
      --fix   repair what has one right answer, then report what is left
```

## diskette down

```text
Stops the board of this project, the board on a port, or the board of a folder, the way Ctrl+C stops diskette serve. --all stops every running board. A board that does not stop within 5 seconds is killed.

Usage:
  diskette down [PORT|FOLDER] [flags]

Examples:
  diskette down
  diskette down 7700
  diskette down --all

Flags:
      --all   stop every running board
```

## diskette edit

```text
Change a ticket's fields or body

Usage:
  diskette edit CODE [flags]

Examples:
  diskette edit DEV-0001 -p High
  diskette edit DEV-0001 -a mara -s current
  diskette edit DEV-0001 --title "Fix the login form" --points 3

Flags:
  -a, --assignee string        team handle, or empty to clear
      --body string            new body text, or - to read it from stdin
      --body-file string       read the new body from a file
      --due string             due date, YYYY-MM-DD, or empty to clear
      --expected-hash string   refuse the edit unless the file still has this hash
  -l, --label stringArray      label (repeatable); replaces the labels, and --label "" clears them
      --parent string          code of the parent epic, or empty to clear
      --points string          story points, or empty to clear
      --position int           0-based place in the ticket's sprint, or in the backlog when it has no sprint; epics are not counted
  -p, --priority string        Critical, High, Medium, Low or Trivial
  -s, --sprint string          sprint code, current for the active sprint, or empty to clear; an epic cannot join one
      --title string           new title
  -t, --type string            feature, task, bug or epic
```

## diskette find

```text
Print a ticket's column and path

Usage:
  diskette find CODE [flags]

Examples:
  diskette find DEV-0001
```

## diskette forget

```text
Removes folders from the list of folders served before, which the tray offers to start, or this project's folder when none is named. Every folder is checked before any is removed: a folder whose board is running, or that is not in the list, is refused and nothing is removed. diskette boards --all lists the folders.

Usage:
  diskette forget [FOLDER...] [flags]

Examples:
  diskette forget
  diskette forget ~/projects/shop
```

## diskette help

```text
Help provides help for any command in the application.
Simply type diskette help [path to command] for full details.

Usage:
  diskette help [command] [flags]
```

## diskette import

```text
The tracker folder is .agent-kit.md's tracker_dir, else docs. Import moves the files and rewrites their links but stages nothing. In a git repository it also sets up the merge driver that resolves .diskette/sequence to the larger counter of each key.

Usage:
  diskette import [flags]

Examples:
  diskette import
```

## diskette init

```text
Make the current folder a diskette project. Without --key, the key is the first letter of each word of the folder's name, or the first three characters of a one-word name, and DEV when that is not a valid key. In a git repository it also sets up the merge driver that resolves .diskette/sequence to the larger counter of each key.

Usage:
  diskette init [--key KEY] [--name NAME] [flags]

Examples:
  diskette init
  diskette init --key DEV --name "My shop"

Flags:
      --key string    the default key that new codes start with, such as DEV (default: taken from the folder name); list more under project.keys in .diskette/config.yml
      --name string   project name (default: the folder name)
```

## diskette link

```text
KIND is blocks, relates or duplicates. The link is written on the first ticket only.

Usage:
  diskette link CODE KIND CODE [flags]

Examples:
  diskette link DEV-0001 blocks DEV-0002
  diskette link DEV-0001 relates DEV-0003
```

## diskette list

```text
Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint, due) or free text. sprint=current names the active sprint, sprint=none the tickets in no sprint, assignee=me the handle diskette whoami prints, due=overdue the tickets past their due date and due=none the ones with no due date. due also takes a YYYY-MM-DD date. Repeating a key matches any of its values; different keys must all match. Tickets list in one order: by rank, then by code, with unranked tickets last.

Usage:
  diskette list [QUERY...] [flags]

Examples:
  diskette list
  diskette list status=in-progress assignee=me
  diskette list sprint=current type=bug

Flags:
      --all   include hidden columns such as archived
```

## diskette mcp

```text
Runs an MCP server on stdin and stdout until the agent disconnects. HANDLE, which must be on the team, is the reporter of the tickets the agent creates, the author of its comments and me in its searches. The second example adds this server to Claude Code.

Usage:
  diskette mcp --as HANDLE [flags]
  diskette mcp [command]

Examples:
  diskette mcp --as claude
  claude mcp add diskette -- diskette mcp --as claude

Available Commands:
  token       Print the bearer token an agent sends to diskette serve's MCP endpoint

Flags:
      --as string   the team handle the agent acts as

Use "diskette mcp [command] --help" for more information about a command.
```

### diskette mcp token

```text
Prints the token that acts as HANDLE, which must be on the team, in this project, making one the first time. While diskette serve runs, an agent sends it as Authorization: Bearer TOKEN to /mcp. The token is kept in diskette.sqlite in your config folder, readable by you alone. --rotate replaces it, and the old one stops working. diskette serve reads the team when it starts, so restart it after adding or removing a handle; a rotated token takes effect at once.

Usage:
  diskette mcp token HANDLE [flags]

Examples:
  diskette mcp token claude
  diskette mcp token claude --rotate

Flags:
      --rotate   replace the token with a new one
```

## diskette move

```text
Moves a ticket to a column, optionally to a place among its tickets.

An epic with tickets follows them through the columns: it stays in the first column until one is under way, moves to the first started column while work goes on, and to the first resolved column once every ticket is resolved. Moving it to another column is refused; reordering it in its column, moving it to the column its tickets give, and archiving it with diskette delete still work.

Usage:
  diskette move CODE COLUMN [flags]

Examples:
  diskette move DEV-0001 in-progress
  diskette move DEV-0001 todo --index 0

Flags:
      --index int   0-based place among the column's tickets, in the one order every list follows
```

## diskette new

```text
Create a ticket under the default key, or the one --key names, in the first column, or the one --column names

Usage:
  diskette new "Title" [flags]

Examples:
  diskette new "Fix login"
  diskette new "Fix login" -t bug -p High -a mara
  diskette new "Add dark mode" -l web -s current

Flags:
  -a, --assignee string     team handle
  -c, --column string       the column to start in, at the bottom of its lane (default the first)
      --due string          due date, YYYY-MM-DD
  -k, --key string          the key the code starts with, one of project.keys in .diskette/config.yml (default project.key)
  -l, --label stringArray   label (repeatable)
      --parent string       code of the parent epic
      --points int          story points
  -p, --priority string     Critical, High, Medium, Low or Trivial (default Medium)
  -s, --sprint string       sprint code, or current for the active sprint; an epic cannot join one
  -t, --type string         feature, task, bug or epic (default feature)
```

## diskette reindex

```text
Rebuild the index from the ticket files

Usage:
  diskette reindex [flags]

Examples:
  diskette reindex
  diskette reindex --force

Flags:
      --force   rebuild without asking
```

## diskette renumber

```text
PATH is the path of a ticket file, which picks one of two tickets that share a code.

Usage:
  diskette renumber CODE|PATH [flags]

Examples:
  diskette renumber DEV-0002
  diskette renumber docs/dev/backlog/DEV-0002/DEV-0002-ticket-add-dark-mode.md
```

## diskette self-update

```text
Installs the latest release of diskette, or the release --version names (older ones and release candidates included), at the path it runs from. It checks the archive's SHA-256 against the release's checksums.txt, and refuses a source build, a folder it cannot write to and a bad download with the installed diskette left as it was. After an update, boards started with diskette up or from the tray restart at the same address with the same write access, and the tray restarts itself, as it does after an upgrade with install.sh, install.ps1 or make install. A board run with diskette serve in a terminal and an agent's diskette mcp keep the old version until you restart them.

Usage:
  diskette self-update [flags]

Examples:
  diskette self-update
  diskette self-update --version 0.2.0

Flags:
      --version string   install this version, such as 0.3.0-rc.1, in place of the latest release
```

## diskette serve

```text
Serves the web board and its JSON API on 127.0.0.1 until interrupted. --port 0 takes a free port. Without --port it listens on serve.port from .diskette/config.yml, else 7700, or on the next free port up to 19 above it when that port is taken. The board has no login: --host 0.0.0.0, :: or a LAN address opens it to your network and prints a warning, and --http is short for --host 0.0.0.0. Only this machine can change tickets unless --http is given, or --host with --allow-writes, and then other devices change them as this clone's handle. --open opens the board in the default browser. /mcp serves the MCP tools over HTTP to an agent that sends a token from diskette mcp token.

Usage:
  diskette serve [flags]

Examples:
  diskette serve
  diskette serve --open
  diskette serve --port 8080

Flags:
      --allow-writes   let other devices on the network change tickets, with --host
      --host string    the address to listen on, 0.0.0.0 for every interface (default "127.0.0.1")
      --http           listen on every interface, the same as --host 0.0.0.0
      --open           open the board in the default browser
      --port int       the port to listen on, 0 for any free one; without it, serve.port from .diskette/config.yml or 7700, or the next free port up to 19 above it
```

## diskette show

```text
Print a ticket's fields, links, documents, body and comments

Usage:
  diskette show CODE [flags]

Examples:
  diskette show DEV-0001
  diskette show DEV-0001 --json
  diskette show DEV-0001 --history

Flags:
      --history   add the ticket's history, oldest first
```

## diskette sprint

```text
Wherever a command takes SPRINT, current names the active sprint.

Usage:
  diskette sprint [flags]
  diskette sprint [command]

Examples:
  diskette sprint new "Login week"
  diskette sprint add SPRINT-0001 DEV-0001 DEV-0002
  diskette sprint start SPRINT-0001

Available Commands:
  add         Put tickets in a sprint
  complete    Close the active sprint and move its open tickets to the next planned sprint
  edit        Change a sprint's name, goal or dates
  list        List the sprints
  new         Plan a sprint
  off         Turn sprints off for the whole project
  on          Turn sprints on for the whole project
  remove      Take tickets out of their sprint
  show        Print a sprint's fields, goal and tickets
  start       Start a planned sprint and record the tickets it commits to

Use "diskette sprint [command] --help" for more information about a command.
```

### diskette sprint add

```text
Put tickets in a sprint. Every code is checked before any ticket changes, and an epic cannot join a sprint: put its tickets in it instead.

Usage:
  diskette sprint add SPRINT CODE... [flags]

Examples:
  diskette sprint add SPRINT-0001 DEV-0001
  diskette sprint add current DEV-0001 DEV-0002
```

### diskette sprint complete

```text
Close the active sprint and move its open tickets to the next planned sprint

Usage:
  diskette sprint complete SPRINT [flags]

Examples:
  diskette sprint complete current
```

### diskette sprint edit

```text
Name and goal change in any state. Start and end change while the sprint is planned or active, and a closed sprint keeps its dates. An active sprint's start and end stay set, and its start stays on or before today. An empty --goal, --start or --end clears the field.

Usage:
  diskette sprint edit SPRINT [flags]

Examples:
  diskette sprint edit SPRINT-0001 --name "Login week"
  diskette sprint edit current --goal "Everyone can log in"

Flags:
      --end string             last day, YYYY-MM-DD; not on a closed sprint
      --expected-hash string   refuse the edit unless the file still has this hash
      --goal string            what the sprint is for, or empty to clear
      --name string            new name
      --start string           first day, YYYY-MM-DD, or empty to clear; not on a closed sprint
```

### diskette sprint list

```text
List the sprints

Usage:
  diskette sprint list [flags]

Examples:
  diskette sprint list
```

### diskette sprint new

```text
Plan a sprint

Usage:
  diskette sprint new "Name" [flags]

Examples:
  diskette sprint new "Login week"
  diskette sprint new "Login week" --goal "Everyone can log in"

Flags:
      --end string     last day, YYYY-MM-DD (default: two weeks from the start)
      --goal string    what the sprint is for
      --start string   first day, YYYY-MM-DD (default: the day it starts)
```

### diskette sprint off

```text
Turn sprints off for the whole project, saved as sprints: false in .diskette/config.yml. Existing sprints and the sprint commands are left as they are.

Usage:
  diskette sprint off [flags]

Examples:
  diskette sprint off
```

### diskette sprint on

```text
Turn sprints on for the whole project, saved as sprints: true in .diskette/config.yml.

Usage:
  diskette sprint on [flags]

Examples:
  diskette sprint on
```

### diskette sprint remove

```text
Take tickets out of their sprint

Usage:
  diskette sprint remove CODE... [flags]

Examples:
  diskette sprint remove DEV-0001
  diskette sprint remove DEV-0001 DEV-0002
```

### diskette sprint show

```text
Print a sprint's fields, goal and tickets

Usage:
  diskette sprint show SPRINT [flags]

Examples:
  diskette sprint show current
  diskette sprint show SPRINT-0001
```

### diskette sprint start

```text
Start a planned sprint and record the tickets it commits to

Usage:
  diskette sprint start SPRINT [flags]

Examples:
  diskette sprint start SPRINT-0001
```

## diskette team

```text
List the team or add to it

Usage:
  diskette team [flags]
  diskette team [command]

Examples:
  diskette team list
  diskette team add mara --name "Mara Silva"

Available Commands:
  add         Add a person or agent to the team
  list        List the people and agents on the team

Use "diskette team [command] --help" for more information about a command.
```

### diskette team add

```text
Add a person or agent to the team

Usage:
  diskette team add HANDLE [flags]

Examples:
  diskette team add mara --name "Mara Silva"
  diskette team add claude --agent --name Claude

Flags:
      --agent          the member is an agent
      --email string   email address
      --name string    display name (default: the handle)
```

### diskette team list

```text
List the people and agents on the team

Usage:
  diskette team list [flags]

Examples:
  diskette team list
```

## diskette tray

```text
Starts the system tray in the background, prints the log file it writes to and returns, so the tray keeps running after you close the terminal. With --foreground it runs in this terminal until Quit. The tray is one Diskette icon. Its menu lists each running board with Open, Copy link and Stop, and under Not running the folders served before with Start and Remove. On macOS, a click on a board's name opens it too. Stop all stops every running board and Start all starts every project listed under Not running, one at a time: first the projects that set serve.port, then the others, each in name order. Each of the two shows when its list has two or more. The menu refreshes within 2 seconds of a board starting or stopping, and it checks an entry when you click it, removing one whose board or folder is gone. One tray runs per user: a second one says so and exits. On Linux the tray needs a display and a tray host; on GNOME, install the AppIndicator extension. With --login on it writes an entry that starts the tray when you log in, and with --login off it removes it; the menu's Start at login item does the same. After self-update, install.sh, install.ps1 or make install replaces diskette, the tray restarts itself on the new version.

Usage:
  diskette tray [flags]

Examples:
  diskette tray
  diskette tray --foreground
  diskette tray --login on

Flags:
      --foreground     run the tray in this terminal until Quit
      --login string   on writes the entry that starts the tray at login, off removes it
```

## diskette unlink

```text
KIND is blocks, relates or duplicates. The link is written on the first ticket only.

Usage:
  diskette unlink CODE KIND CODE [flags]

Examples:
  diskette unlink DEV-0001 blocks DEV-0002
  diskette unlink DEV-0001 relates DEV-0003
```

## diskette up

```text
Starts the board as diskette serve does, in the background, and returns once it answers, printing its address and the log file the board writes to. With a board already running for this project it prints that board's address and starts no second one. diskette boards lists the running boards and diskette down stops them. With --json it prints the board as diskette boards --json does. Once the board answers, up starts diskette tray in the background, unless --no-tray is given, the tray is already running, or this is a Linux session with no display. With --all it starts, from any folder, the board of each project served before that is not running, one at a time: first the projects that set serve.port, then the others, each in name order. diskette boards --all lists those projects, and one whose folder no longer holds a project is removed from that list. A board that does not start is a warning, the others still start, and the command exits with code 1. With --json it prints an array of the boards it started. --all takes no other flag that sets how a board is served.

Usage:
  diskette up [flags]

Examples:
  diskette up
  diskette up --open
  diskette up --no-tray
  diskette up --all

Flags:
      --all            start the board of every project served before
      --allow-writes   let other devices on the network change tickets, with --host
      --host string    the address to listen on, 0.0.0.0 for every interface (default "127.0.0.1")
      --http           listen on every interface, the same as --host 0.0.0.0
      --no-tray        do not start the system tray
      --open           open the board in the default browser
      --port int       the port to listen on, 0 for any free one; without it, serve.port from .diskette/config.yml or 7700, or the next free port up to 19 above it
```

## diskette whoami

```text
Without HANDLE, prints the handle this clone acts as and where it came from: the handle set for this clone, else the team member whose email is git's user.email or whose name is git's user.name, else a handle made from git's user.email or user.name, else one made from the machine login. A handle made from git or the login is never written to a file, and no ticket can be assigned to it until it is on the team. With HANDLE, which must be on the team, sets it in .diskette/local.yml, which git ignores.

Usage:
  diskette whoami [HANDLE] [flags]

Examples:
  diskette whoami
  diskette whoami mara
```

## diskette wiki

```text
The pages are the Markdown files under docs/wiki. PAGE is a file's path under that folder with / and without .md, such as coding/home. Files and folders whose names start with a dot are not pages. The names home, sidebar and footer at the top of docs/wiki are reserved for the wiki's home page, sidebar and footer.

Usage:
  diskette wiki [flags]
  diskette wiki [command]

Examples:
  diskette wiki list
  diskette wiki show coding/home

Available Commands:
  backlinks   List the pages and tickets that link to a wiki page
  delete      Remove a wiki page
  list        List the wiki pages
  rename      Rename or move a wiki page and rewrite the links to it
  resolve     Show what a double-bracket link opens
  show        Print a wiki page's text
  write       Create or replace a wiki page

Use "diskette wiki [command] --help" for more information about a command.
```

### diskette wiki backlinks

```text
Lists the pages, then the tickets, that hold a relative link or a double-bracket link to the page. A ticket's description, comments and documents count. PAGE is the path diskette wiki list prints.

Usage:
  diskette wiki backlinks PAGE [flags]

Examples:
  diskette wiki backlinks coding/home
  diskette wiki backlinks coding/home --json
```

### diskette wiki delete

```text
Removes the page's file after asking. The home page, sidebar and footer cannot be deleted.

Usage:
  diskette wiki delete PAGE [flags]

Examples:
  diskette wiki delete work/onboarding
  diskette wiki delete work/onboarding --yes

Flags:
      --yes   skip the confirmation
```

### diskette wiki list

```text
List the wiki pages

Usage:
  diskette wiki list [flags]

Examples:
  diskette wiki list
  diskette wiki list --json
```

### diskette wiki rename

```text
FROM and TO are page paths under docs/wiki without .md. Relative links to the page are rewritten, and double-bracket links when the file's name changes. Git sees the move once you stage it.

Usage:
  diskette wiki rename FROM TO [flags]

Examples:
  diskette wiki rename work/onboarding team/onboarding
  diskette wiki rename work/onboarding work/welcome --json
```

### diskette wiki resolve

```text
NAME is what a link holds between its brackets, such as Components or Components#Props. --from is the page the link is on, which wins between pages of one name.

Usage:
  diskette wiki resolve NAME [flags]

Examples:
  diskette wiki resolve Components#Props
  diskette wiki resolve Components --from coding/home --json

Flags:
      --from string   the page the link is on
```

### diskette wiki show

```text
Prints the page's file as it is. PAGE is the path diskette wiki list prints, such as coding/home, with / and without .md.

Usage:
  diskette wiki show PAGE [flags]

Examples:
  diskette wiki show home
  diskette wiki show coding/home --json
```

### diskette wiki write

```text
Writes the page from the file --file names, or from standard input without it, and ends it with one line ending: CRLF when every line has one, and LF otherwise. Without --expected-hash the page is new, and the folders it needs are made. To replace a page, send the hash that diskette wiki show PAGE --json prints, so a change made since you read it is never overwritten.

Usage:
  diskette wiki write PAGE [flags]

Examples:
  diskette wiki write work/onboarding --file onboarding.md
  diskette wiki write work/onboarding --file onboarding.md --expected-hash HASH

Flags:
      --expected-hash string   replace the page that has this hash
      --file string            read the page from a file
```
