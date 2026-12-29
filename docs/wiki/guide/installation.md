---
publish: true
---

# Installation

Diskette is a single program. An install script downloads it on Linux, macOS and Windows, and you can also build it from source.

## Install a release

Releases are built for Linux, macOS and Windows on amd64 and arm64. On Linux and macOS the script needs `curl` or `wget`, `sha256sum` or `shasum`, `tar` and `gzip`:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
```

On Windows, run this in PowerShell:

```powershell
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

The script compares the download with the release's checksum before it installs anything. It installs these:

| System | Program | App launcher for the tray |
|---|---|---|
| Linux | `~/.local/bin/diskette` | `~/.local/share/applications/diskette.desktop` and its icons |
| macOS | `~/.local/bin/diskette` | `~/Applications/Diskette.app` |
| Windows | `%LOCALAPPDATA%\Programs\diskette\diskette.exe` | a Start menu shortcut |

The script leaves your `PATH` and shell profile as they are. If the folder is not on your `PATH`, the script says so at the end. For bash or zsh, add this line to your startup file and open a new terminal:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

Check the install:

```bash
diskette --version
```

To read the script before you run it, download it first:

```bash
curl -fsSLO https://raw.githubusercontent.com/lioneil/diskette/main/install.sh
```

```bash
less install.sh
```

```bash
sh install.sh
```

## Choose the version and folder

The script reads two environment variables. `DISKETTE_VERSION` is the version to install, such as `0.2.0`. `DISKETTE_INSTALL_DIR` is the folder to install in.

On Linux and macOS, set them after the pipe:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | DISKETTE_VERSION=0.2.0 DISKETTE_INSTALL_DIR="$HOME/bin" sh
```

On Windows, set them before the command:

```powershell
$env:DISKETTE_VERSION = "0.2.0"
```

```powershell
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

The variable stays set in that PowerShell window. Remove it before you run the script again for the latest release:

```powershell
Remove-Item Env:DISKETTE_VERSION
```

## Tab completion

The Tab key completes commands, flags, ticket codes, columns, handles and sprints. Add the line for your shell to its startup file, then open a new terminal.

For bash, add this to `~/.bashrc`. It needs the `bash-completion` package:

```bash
source <(diskette completion bash)
```

For zsh, add this to `~/.zshrc`, after `compinit`:

```zsh
source <(diskette completion zsh)
```

For fish, add this to `~/.config/fish/config.fish`:

```fish
diskette completion fish | source
```

For PowerShell, add this to your profile:

```powershell
diskette completion powershell | Out-String | Invoke-Expression
```

## Update

```bash
diskette self-update
```

It checks the new archive's checksum before it replaces the program. If the update fails, the installed version stays. To install a particular version, an older one included, name it:

```bash
diskette self-update --version 0.2.0
```

`self-update` needs write access to the folder that holds the program. It refuses a program built from source.

After an update, the tray and the boards started in the background restart on the new version. A board started with `diskette serve` and an agent's `diskette mcp` keep the old version until you restart them.

Running the install script again also upgrades. Only the tray restarts by itself then. Restart a background board by hand, from its project folder:

```bash
diskette down
```

```bash
diskette up
```

## The release check

A released version asks GitHub for a newer release when you run a command in a terminal and while a board is running, at most once every 24 hours for the whole machine. A command does not wait for the answer. When a newer release exists, `diskette --version`, `diskette serve` and the board's About window say so. The board also shows a dot on the user menu and a New version row in the menu and in Settings, which shows the update command.

The check is off in a source build and when the `CI` variable is set. To turn it off yourself on Linux or macOS, add this to your shell profile:

```bash
export DISKETTE_NO_UPDATE_CHECK=1
```

On Windows, add this to your PowerShell profile:

```powershell
$env:DISKETTE_NO_UPDATE_CHECK = "1"
```

A tray started at login does not read your shell profile, and neither do the boards it starts. Diskette therefore remembers whether the variable was set for the last command you ran in a terminal, and boards follow that choice. After you change your profile, run a command such as `diskette --version` in a new terminal.

## Build from source

These steps are for Linux and macOS. You need git, make, Go 1.26, and Node.js 22 with npm.

```bash
git clone https://github.com/lioneil/diskette.git
```

```bash
cd diskette
```

```bash
make install
```

This builds the web board and installs the program in `~/.local/bin`. To use another folder, set `BINDIR`:

```bash
make install BINDIR="$HOME/bin"
```

A source build reports its version as `dev`. To update it, run these in the cloned folder:

```bash
git pull
```

```bash
make install
```

## Uninstall

Stop your boards first, and choose Quit in the tray menu:

```bash
diskette down --all
```

On Linux and macOS, remove the launcher and the login entry, then the program:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh -s -- --uninstall
```

```bash
rm ~/.local/bin/diskette
```

On Windows:

```powershell
$env:DISKETTE_UNINSTALL = "1"
```

```powershell
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

```powershell
Remove-Item Env:DISKETTE_UNINSTALL
```

```powershell
Remove-Item "$env:LOCALAPPDATA\Programs\diskette" -Recurse
```

For a source build, run this in the cloned folder, with the same `BINDIR` if you set one:

```bash
make uninstall
```

Your projects and their tickets stay as they are. Diskette also keeps a list of your boards, their logs and the tokens of your [agents](ai-agents-and-mcp.md) in a `diskette` folder. You can delete it when you no longer use Diskette:

| System | Folder |
|---|---|
| Linux | `~/.config/diskette` |
| macOS | `~/Library/Application Support/diskette` |
| Windows | `%AppData%\diskette` |

Next: [Getting started](getting-started.md).
