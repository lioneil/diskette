---
publish: true
---

# Ticket files

Diskette stores every ticket, comment and document as a markdown file in your repository, and the history of each ticket as YAML files. This page describes the layout, the front matter and what happens when you change the files.

## Folder layout

The tickets folder is `docs/dev/` unless the `root` key in [`config.yml`](configuration.md) names another one. It has one folder for each column, and each ticket has a folder inside its column:

```
docs/dev/
  .gitignore
  in-progress/
    DEV-0001/
      DEV-0001-ticket-add-a-login-form.md
      DEV-0001-spec-add-a-login-form.md
      comments/
        DEV-0001-comment-20261225-133923-sam.md
      images/
        login.png
      progress/
        DEV-0001-progress-add-a-login-form.md
  sprints/
    SPRINT-0001-login-week.md
```

The history of the tickets is outside the tickets folder, with one folder for each code:

```
.diskette/
  history/
    DEV-0001/
      DEV-0001-history-20261225-053923-120-sam.yml
```

The name of the ticket folder is the code, and the name of its parent folder is the column. Neither value is repeated in the front matter.

## File names

| File | Name |
|---|---|
| Ticket | `<code>-ticket-<slug>.md` |
| Document | `<code>-<kind>-<slug>.md` |
| Comment | `comments/<code>-comment-<date>-<time>-<handle>.md` |
| Image | `images/<name>.<extension>` |
| History entry | `.diskette/history/<code>/<code>-history-<date>-<time>-<milliseconds>-<handle>.yml` |

The slug is the title in lowercase, with each run of characters other than `a` to `z` and `0` to `9` turned into a hyphen. It is at most 60 characters, and a title with no usable character gives `untitled`. The file keeps its name when you change the title.

## Ticket front matter

A ticket file starts with a block like this, followed by the body in markdown:

```yaml
---
title: Add a login form
type: feature
priority: Medium
reporter: sam
created: 2026-12-25T13:39:23+08:00
updated: 2026-12-25T13:39:23+08:00
assignee: sam
parent: DEV-0003
due: 2027-01-15
points: 5
links: {blocks: [DEV-0002]}
sprint: SPRINT-0001
---
```

Diskette writes `title`, `type`, `priority`, `created` and `updated` on every new ticket. It writes the other keys only when they have a value.

| Key | Type | Allowed values | Optional |
|---|---|---|---|
| `title` | text | any text that is not blank | no |
| `type` | text | one of `types` in `config.yml`: `feature`, `task`, `bug` or `epic` by default | no |
| `priority` | text | `Critical`, `High`, `Medium`, `Low` or `Trivial` | no |
| `created` | RFC 3339 time | set when the ticket is created | no |
| `updated` | RFC 3339 time | set on every change made by Diskette | no |
| `reporter` | text | the handle that created the ticket | yes |
| `assignee` | text | a handle from the [team](teams.md) | yes |
| `labels` | list of text | any labels, such as `[web, api]` | yes |
| `points` | whole number | 0 or more | yes |
| `due` | date | `YYYY-MM-DD` | yes |
| `parent` | text | the code of an epic. An epic has no parent | yes |
| `sprint` | text | a [sprint](sprints.md) code. An epic cannot join a sprint | yes |
| `rank` | whole number | the place of the ticket in lists, set when you reorder tickets | yes |
| `links` | mapping | `blocks`, `relates` and `duplicates`, each a list of codes | yes |
| `resolved` | RFC 3339 time | set when the ticket enters a resolved column, removed when it leaves | yes |

Diskette keeps keys it does not know and your YAML comments when it rewrites a file. Older files may hold the priorities `Highest` and `Lowest`, which read as `Critical` and `Trivial`. They may also hold an `order` key, which is retired. `diskette doctor --fix` updates both.

A new ticket gets its body from the template of its type. To use your own, add `.diskette/templates/<type>.md`. The text `{{code}}` and `{{title}}` in a template is replaced with the values of the ticket.

## Links

A link is written on one ticket and shown on both:

```bash
diskette link DEV-0001 blocks DEV-0002
```

The kinds are `blocks`, `relates` and `duplicates`. The other ticket then lists `DEV-0001` under blocked by:

```bash
diskette show DEV-0002
```

To remove the link:

```bash
diskette unlink DEV-0001 blocks DEV-0002
```

## Comments

Each comment is a separate file, so adding one never changes the ticket file:

```bash
diskette comment DEV-0001 "Ready for review"
```

The file has its own front matter:

```yaml
---
author: sam
created: 2026-12-25T13:39:23+08:00
---
```

`author` is the handle that wrote the comment. Comments are flat. To answer someone, name them in the text as `@handle`. The ID is the date, time and handle from the file name.

You can change or remove a comment you wrote:

```bash
diskette comment edit DEV-0001 20261225-133923-sam "Ready for a second review"
diskette comment delete DEV-0001 20261225-133923-sam
```

An edit replaces the text and adds `edited`, the time of the change, to the front matter. Deleting removes the file, and the `comments/` folder when it was the last one. Only the comment's `author` can edit or delete it with these commands, the web API or MCP.

## Images

The images of a ticket are in the `images/` folder inside the ticket folder, so they move and are committed with the ticket.

On the board, open the description or a comment for editing. Then paste an image, drop an image file on the editor, or press **Insert image** in the toolbar. The image appears in the text.

From the command line, add one with:

```bash
diskette attach DEV-0001 ~/Pictures/login.png
```

The command prints the markdown for the ticket file:

```markdown
![](images/login.png)
```

The words between the brackets describe the image, and the board shows them under it. A new image has none.

A document in the ticket folder uses the same path. A comment file is one folder lower, so it uses this path:

```markdown
![](../images/login.png)
```

An image is a PNG, JPEG, GIF, WebP or SVG file of up to 10 MB. The content of the file decides its type and its extension. The name is made into a slug as a title is. A file without a usable name is called `image-<date>-<time>`. A name that Windows reserves, such as `con`, gets `image-` before it. A taken name gets a number, such as `login-2.png`.

The board removes an image that you added in an edit when you cancel the edit, or when you save a text that no longer names it. It keeps the file while a saved text of the ticket or another open edit on the page names it. Any other image stays until someone deletes the file.

## Documents and local kinds

A document is any other markdown file in the ticket folder that is named after the code and a kind:

```bash
diskette doc DEV-0001 spec
```

A kind is one lowercase word of letters and digits, other than `ticket` and `comment`. A `spec` or a `plan` starts with a skeleton, and a bug gets its own plan skeleton. Other kinds start with the title only. Your own skeletons go in `.diskette/templates/docs/` as `spec.md`, `plan.md` or `plan-bug.md`. If the ticket already has a document of that kind, the command prints its path. [Ticket and document types](ticket-and-document-types.md) explains what each kind is for.

The kinds listed in `local_kinds` stay on your computer. `progress` is the default one. Its documents go in a `progress/` folder inside the ticket folder, and `docs/dev/.gitignore` keeps that folder out of git. The `artifacts/` and `sdd/` folders of a ticket are ignored too.

## History

Every change of a ticket adds a file to `.diskette/history/<code>/`. The files are part of your repository, so commit them with the ticket. A new one is untracked, so add it with `git add`: `git commit -a` leaves it out, and a stash needs `-u` to take it along.

Each change is its own file, so two branches that change the same ticket merge without a conflict in the history. The files stay in place when a ticket moves, so this also holds when one branch moves the ticket. The date and time in the file name are in UTC, and the handle is `unknown` when the author is not known.

The history is only as safe as the `.diskette/` folder. You lose it if you delete the folder or have git ignore it. A ticket folder that you copy to another place leaves its history behind. `diskette delete --hard` removes the history with the ticket. If you delete a ticket folder yourself, its history stays, and Diskette does not give that code to a new ticket.

You read a ticket's history on the History tab of its drawer on the board, with `diskette show CODE --history`, from `ticket_get` with `history: true`, or from `GET /api/v1/tickets/CODE/history`. A ticket with no history files answers with one `create` entry, from its `created` time and its reporter. Because that entry has no `via`, as with every history that starts after the ticket was created, the board says that earlier changes were not recorded. In an answer, `body` holds the names of the changed sections under `sections`, and a `create` entry has no values.

An entry looks like this:

```yaml
at: 2026-12-28T09:14:02.511+08:00
by: sam
via: web
action: move
changes:
  column: {from: backlog, to: in-progress}
```

| Key | Meaning |
|---|---|
| `at` | when the change was recorded, in RFC 3339 with milliseconds. An entry is dated just after the latest one when a clock was ahead, so its time can be later than the real one |
| `by` | the handle that made the change, left out when it is not known |
| `via` | `cli`, `web` or `mcp`, left out for a change made outside Diskette |
| `action` | `create`, `edit`, `move`, `renumber` or `document`. It is `move` when only the column changed |
| `state` | in a `create` entry, the values of the ticket |
| `changes` | the fields that changed, each with its `from` and `to` value |
| `document` | in a `document` entry, the kind of the new document |

The recorded fields are `column`, `title`, `type`, `priority`, `assignee`, `reporter`, `labels`, `points`, `due`, `parent`, `sprint`, `blocks`, `relates`, `duplicates` and `body`. For `body`, an entry names each section that changed with a short fingerprint of its text, or an empty string when the section is gone. A section starts at a heading of level 1 to 3. The text itself stays in git. A `renumber` entry also has `code`, with the old and the new code. Comments, images, `rank`, `updated` and `resolved` are not recorded, and neither is a link whose folder path changed because its target moved.

Replaying the entries gives the values the ticket should have. When a ticket file differs from them, the next command or the running board records the difference with no `by` and no `via`. Switching branches and pulling bring the ticket and its history together, so they record nothing.

A ticket with no history gets one at its next change. The first entry is dated with the time the ticket was created, names its reporter and holds the values from before the change. For a hand edit, those are the values of the copy git has in its index, or the last ones Diskette read when git has no copy. A hand edit that is staged or committed before the next command, or before the running board sees it, is therefore not recorded for such a ticket.

Diskette records nothing for a ticket file that is in a merge conflict or whose front matter cannot be read in full, and a command that leaves such a ticket unrecorded warns. It also records nothing while two ticket files share a code. While git holds `index.lock`, the running board, the commands that only read and `diskette reindex` wait to record what they find. A command that changes tickets, `diskette doctor --fix` included, records it at once.

A history file that cannot be read is skipped with a warning. Only a regular file of at most 1 MiB is read, and nothing is written when `.diskette/history` or the folder of a code in it is a symbolic link.

## Columns

The default columns are `backlog`, `todo`, `in-progress`, `review`, `done` and `archived`. You can change them in [`config.yml`](configuration.md). A ticket can move from any column to any other:

```bash
diskette move DEV-0001 review
```

A move does the following:

1. It moves the ticket folder into the folder of the new column.
2. It updates `updated`, and adds or removes `resolved`.
3. It rewrites the relative links in the tickets folder and in `docs/wiki/` that pointed at the old path.

Use `--index` to choose the place among the tickets of the column, where 0 is the top:

```bash
diskette move DEV-0001 todo --index 0
```

An epic with tickets follows them. It stays in the first column until one of them is under way, then moves to the first started column, and to the first resolved column when all of them are resolved. Archived tickets do not count.

## Codes

A code is the project key and a number, such as `DEV-0001`. The last number used is in `.diskette/sequence`, which you commit. With a git remote, Diskette also reserves each number on the hidden ref `refs/diskette/sequence`. [Teams](teams.md) explains the reservation and what to do with a duplicate.

## Archived tickets

Deleting a ticket moves it to the `archived` column:

```bash
diskette delete DEV-0002
```

The column is hidden, so `diskette list` leaves it out. To include it:

```bash
diskette list --all
```

To remove the folder and the history of the ticket from disk, add `--hard`. Diskette asks for confirmation first, and refuses while other tickets name this one as their parent:

```bash
diskette delete DEV-0002 --hard
```

## Editing by hand

You can edit, add and move the files in any editor. Diskette reads the changes on the next command, and the board shows them while it runs. A ticket you write by hand needs a folder named after its code and a file named `<code>-ticket-<slug>.md` with front matter. Moving a folder yourself does not rewrite links or set `resolved`, so prefer `diskette move`.

These commands look after the files:

| Command | What it does |
|---|---|
| `diskette check` | Reports problems and exits with code 1 if there is any. It suits a CI job or a git hook |
| `diskette doctor` | Reports the same problems, and also a missing merge driver in this clone |
| `diskette doctor --fix` | Repairs the problems that have one right answer |
| `diskette reindex` | Rebuilds the local index from the files. It asks first, and `--force` skips the question |

`doctor --fix` repairs a ticket folder split between two columns, a low sequence number, duplicate codes, the merge driver, old `.gitignore` lines, retired priority names, ticket ranks, and a broken link when exactly one file matches it. You have to fix unreadable front matter, a folder with no ticket file, two active sprints and references to missing tickets yourself.

The index in `.diskette/state.sqlite` is a cache. The files remain the record, and git ignores the index.

## Wiki folder

The markdown files in `docs/wiki/` are the wiki of the project. The board shows them on its Wiki page, and these commands read, write, rename and delete them:

```bash
diskette wiki list
```

```bash
diskette wiki show coding/home
```

```bash
diskette wiki write work/onboarding --file onboarding.md
```

```bash
diskette wiki rename work/onboarding team/onboarding
```

```bash
diskette wiki delete work/onboarding
```

```bash
diskette wiki backlinks coding/home
```

`wiki rename` moves a page and rewrites the links to it, and `wiki backlinks` lists the pages and tickets that link to a page, as [Linking pages](linking.md) explains.

`wiki write` reads the page from standard input when `--file` is left out. It creates a new page, and replaces one only with the hash that `diskette wiki show PAGE --json` prints, sent as `--expected-hash`. `wiki delete` asks before it removes the file, and refuses `home`, `sidebar` and `footer`.

A page is addressed by its path under `docs/wiki/` without `.md`. Its title is its first heading. Files and folders that start with a dot are not pages. The names `home`, `sidebar` and `footer` at the top of the folder are reserved for the home page, sidebar and footer of the wiki.
