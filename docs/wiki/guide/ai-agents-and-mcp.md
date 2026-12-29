---
publish: true
---

# AI agents and MCP

Diskette has an MCP server that lets an AI agent read and change the tickets under its own handle. An agent connects over standard input and output, or over HTTP through a running board.

## Before you connect

Each agent needs a handle on the [team](teams.md):

```bash
diskette team add claude --agent --name Claude
```

The handle becomes the reporter of the tickets the agent creates, the author of its comments and `me` in its searches.

## Over stdio

The client starts `diskette mcp` itself. In Claude Code, run this from the project folder:

```bash
claude mcp add diskette -- diskette mcp --as claude
```

Other clients usually take a command and its arguments. Use `-C` to name the project folder if the client starts the server somewhere else:

```json
{
  "mcpServers": {
    "diskette": {
      "command": "diskette",
      "args": ["-C", "/path/to/shop", "mcp", "--as", "claude"]
    }
  }
}
```

## Over HTTP

A running board serves MCP at `/mcp`. Start the board:

```bash
diskette up
```

Print the token of the agent:

```bash
diskette mcp token claude
```

Then register the server in Claude Code, with the printed token in place of `TOKEN`:

```bash
claude mcp add --transport http diskette http://localhost:7700/mcp --header "Authorization: Bearer TOKEN"
```

For another client, give it the URL `http://localhost:7700/mcp` and the header `Authorization: Bearer TOKEN`. Change the port if your board uses another one.

A token belongs to one handle in one project folder. It is stored in your config folder, readable by you alone. To replace it, after which the old one stops working:

```bash
diskette mcp token claude --rotate
```

The board reads the team when it starts, so restart it after you add or remove a handle. A board listens only on your own computer by default. An agent on another machine needs a board started with `--host` or `--http`. A token allows changes from another machine even without `--allow-writes`, so treat it as a password, and read [Boards and the system tray](boards-and-tray.md) before you open a board to a network.

## Tools

An argument marked with `?` is optional. Codes look like `DEV-0001`, dates are `YYYY-MM-DD`, and a sprint is a sprint code or `current`.

### Reading

| Tool | Arguments | Returns |
|---|---|---|
| `ticket_search` | `query?` (string), `all?` (boolean) | the matching tickets without their bodies. `all` includes hidden columns |
| `ticket_get` | `code` (string), `history?` (boolean) | a ticket with its body, links, documents, comments and hash. `history` adds every edit and move with who made it, oldest first |
| `doc_get` | `code` (string), `kind` (string) | one document with its hash |
| `sprint_current` | none | the active sprint with its goal, points and tickets |
| `sprint_list` | none | the sprints with their state, dates and points |
| `sprint_get` | `sprint` (string) | a sprint with its goal, points, tickets and hash |
| `team_list` | none | the members of the team |
| `wiki_list` | none | the wiki pages with their titles |
| `wiki_get` | `page` (string) | a wiki page with its text, hash and double-bracket links. The page is a path such as `coding/home` |
| `wiki_resolve` | `name` (string), `from?` (string) | what a [double-bracket link](linking.md) opens. `name` is the text between the brackets and `from` the page the link is on |
| `wiki_backlinks` | `page` (string) | the pages and tickets that link to the page, pages first |

`query` takes `key=value` terms and free words. The keys are `status` or `column`, `type`, `priority`, `assignee`, `label`, `sprint` and `due`. `assignee=me` is the agent, `sprint=current` the active sprint and `sprint=none` the tickets in no sprint. `due=overdue` is the tickets past their due date and `due=none` the ones with no due date, and `due` also takes a `YYYY-MM-DD` date.

### Tickets and documents

| Tool | Arguments |
|---|---|
| `ticket_create` | `title` (string), `type?` (string), `priority?` (string), `assignee?` (string), `points?` (integer), `due?` (string), `parent?` (string), `sprint?` (string), `labels?` (list of strings), `body?` (string), `column?` (string), `key?` (string) |
| `ticket_update` | `code` (string), `expected_hash` (string), `title?`, `type?`, `priority?`, `assignee?`, `due?`, `parent?`, `sprint?`, `body?` (strings), `points?` (integer), `clear_points?` (boolean), `labels?` (list of strings), `position?` (integer) |
| `ticket_move` | `code` (string), `column` (string), `position?` (integer) |
| `ticket_comment` | `code` (string), `text` (string) |
| `comment_edit` | `code` (string), `id` (string), `text` (string), `expected_hash` (string) |
| `comment_delete` | `code` (string), `id` (string) |
| `ticket_link` | `code` (string), `kind` (`blocks`, `relates` or `duplicates`), `target` (string), `remove?` (boolean) |
| `doc_write` | `code` (string), `kind` (string), `content` (string), `expected_hash?` (string) |
| `ticket_attach` | `code` (string), `name?` (string), `data?` (string), `file?` (string) |
| `wiki_write` | `page` (string), `content` (string), `expected_hash?` (string) |
| `wiki_rename` | `from` (string), `to` (string) |

`ticket_create` uses `feature` and `Medium` when `type` and `priority` are left out, and the first column when `column` is. `ticket_update` keeps every field you leave out. An empty string clears `assignee`, `due`, `parent` or `sprint`, and `labels` replaces the whole list. A `position` counts from 0.

`ticket_attach` adds an image to the folder of a ticket. It takes the bytes of the image in base64 as `data`, or the path of a file as `file`, and only one of the two. `file` works over stdio only, so an agent that connects over HTTP sends `data`. The result holds `markdown` for the ticket and `comment_markdown` for a comment. The words between the brackets describe the image, and the board shows them under it. A new image has none. [Ticket files](ticket-files.md) lists the types and the size limit.

`wiki_rename` renames or moves a page and [rewrites the links to it](linking.md#renaming-a-page). Its result lists the files that could not be updated in `failed` and the links that now open something else in `retargeted`.

`comment_edit` and `comment_delete` change only comments the agent wrote. `ticket_get` returns the ID and hash of each comment.

### Sprints and settings

| Tool | Arguments |
|---|---|
| `sprint_new` | `name` (string), `goal?` (string), `start?` (string), `end?` (string) |
| `sprint_edit` | `sprint` (string), `expected_hash` (string), `name?`, `goal?`, `start?`, `end?` (strings) |
| `sprint_add` | `sprint` (string), `codes` (list of strings) |
| `sprint_remove` | `codes` (list of strings) |
| `sprint_start` | `sprint` (string) |
| `sprint_complete` | `sprint` (string) |
| `settings_update` | `sprints?` (boolean), which turns [sprints](sprints.md) on or off for the project |

## Resources

| Resource | Content |
|---|---|
| `diskette://board` | every ticket in the visible columns, without bodies |
| `diskette://ticket/{code}` | one ticket with its body, links, documents and comments |

## Expected hash

`expected_hash` stops an agent from overwriting a change it has not seen. The hash identifies the content of a file at the time it was read.

1. The agent calls `ticket_get`, `doc_get`, `sprint_get` or `wiki_get` and keeps the hash.
2. It sends that hash as `expected_hash` with its change.
3. If the file has changed in between, the call fails with a `conflict` error. The agent reads the file again and retries.

`ticket_update`, `sprint_edit` and `comment_edit` refuse a call without the hash, even though the tool schema lists it as optional. `comment_edit` takes the hash of the comment, which `ticket_get` returns with each comment. `doc_write` needs it to replace a document, and takes none for a new one. `wiki_write` does the same for a wiki page.

An error comes back as JSON with a `code`, a `message` and often a `hint`:

```json
{"error":{"code":"validation","message":"ticket_update needs expected_hash","hint":"call ticket_get DEV-0004 and send the hash it returns"}}
```

## What an agent cannot do

Through MCP, an agent has no tool to do any of these:

- Delete a ticket folder. It can only move a ticket to `archived`.
- Add or change team members, or change which handle a clone acts as.
- Edit or delete a comment someone else wrote.
- Delete a wiki page.
- Create a project, repair files or renumber a ticket.
- Change any setting other than `sprints`.

An agent with access to your files or a terminal can do more than the MCP tools allow. Review its changes in git as you would any other.
