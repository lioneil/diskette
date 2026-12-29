---
publish: true
---

# Configuration

A project is configured in `.diskette/config.yml`, which the team shares through git. A second file, `.diskette/local.yml`, holds the settings of one clone.

## Files in `.diskette`

| File | What it holds | In git |
|---|---|---|
| `config.yml` | the settings of the project | yes |
| `team.yml` | the people and agents, see [Teams](teams.md) | yes |
| `sequence` | the last number of each key | yes |
| `templates/` | your own ticket and document templates, if you add any | yes |
| `history/` | the [history](ticket-files.md#history) of each ticket | yes |
| `local.yml` | the handle of this clone | no |
| `state.sqlite` | a local index of the tickets | no |
| `lock` | a lock that stops two writes at once | no |

`diskette init` writes `.diskette/.gitignore` to leave the last three out.

## Example

This file sets every key:

```yaml
project:
  key: DEV
  keys: [DEV, OPS]
  name: Shop
root: docs/dev
workflow:
  columns:
    - backlog
    - todo
    - in-progress
    - review
    - done
    - archived
  started:
    - in-progress
    - review
  resolved:
    - done
    - archived
  hidden:
    - archived
sequence:
  remote: origin
serve:
  port: 7800
sprints: true
types:
  - feature
  - task
  - bug
  - epic
local_kinds:
  - progress
```

## Keys in `config.yml`

The default column below is the value `diskette init` writes. Where `init` writes nothing, it is what Diskette does when the key is missing. `root` and `workflow.columns` are required, so keep them when you edit the file by hand.

| Key | Default | Effect |
|---|---|---|
| `project.key` | `--key`, or taken from the folder name | The key of new codes. 2 to 10 capital letters or digits, starting with a letter. `SPRINT` is reserved |
| `project.keys` | missing: `project.key` alone | Every key of the project. It must include `project.key`. Choose one with `diskette new --key` |
| `project.name` | the folder name | The name shown by the board and the list of boards |
| `root` | `docs/dev` | The tickets folder, relative to the project. It cannot contain `..`. `./` puts the column folders at the top of the project |
| `workflow.columns` | `backlog`, `todo`, `in-progress`, `review`, `done`, `archived` | The columns in order. New tickets start in the first one. Names use lowercase letters, digits and hyphens. `archived` is required, and `sprints` and `releases` are reserved |
| `workflow.started` | `in-progress`, `review` | The columns where work is under way, which an epic follows. When missing: the columns from the third one up to the first resolved column |
| `workflow.resolved` | `done`, `archived` | The columns where a ticket is finished. They set `resolved` and count toward sprint points |
| `workflow.hidden` | `archived` | The columns that lists leave out unless you ask for them |
| `sequence.remote` | missing: detected | The git remote that reserves codes, or `off`. Detection takes the remote of the current branch, then `origin`, then the only remote |
| `serve.port` | missing: 7700 | The first port `diskette serve` tries. If it is taken, serve tries up to 19 ports above it. `--port` overrides it |
| `sprints` | missing: `true` | `true` or `false`, see [Sprints](sprints.md) |
| `types` | `feature`, `task`, `bug`, `epic` | The ticket types. Keep `feature`, which `diskette new` uses by default, and `epic` if you group tickets |
| `local_kinds` | `progress` | The document kinds that stay out of git |

The team is in `team.yml`. A `team` key in `config.yml` is refused.

## Keys in `local.yml`

| Key | Default | Effect |
|---|---|---|
| `handle` | missing: found from git, see [Teams](teams.md) | The team handle this clone acts as |

`diskette whoami` writes this file:

```bash
diskette whoami sam
```

## Environment variables

| Variable | Effect |
|---|---|
| `NO_COLOR` | Any value turns off color, as `--no-color` does |
| `COLORTERM` | `truecolor` or `24bit` tells Diskette that the terminal shows full color, which it uses for the logo |
| `DISKETTE_NO_UPDATE_CHECK` | Any value turns off the daily check for a new release. Boards follow it as the last command you ran in a terminal saw it |
| `CI` | Any value also turns off the release check |
| `HOME` | Your home folder, which the folders below are taken from |
| `XDG_CONFIG_HOME` | On Linux, the config folder that holds the list of boards and the MCP tokens, in `diskette/diskette.sqlite` |
| `XDG_CACHE_HOME` | On Linux, the cache folder the tray uses |
| `DISPLAY`, `WAYLAND_DISPLAY` | On Linux, one of them must be set for `diskette up` to start the tray |
| `USER`, `USERNAME` | The login used to make a handle when the system cannot look up your account |

The install scripts read `DISKETTE_VERSION`, `DISKETTE_INSTALL_DIR` and, on Windows, `DISKETTE_UNINSTALL`. See [Installation](installation.md).
