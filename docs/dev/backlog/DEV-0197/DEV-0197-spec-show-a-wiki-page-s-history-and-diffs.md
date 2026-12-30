# Show a wiki page's history and diffs

A person reading a wiki page opens its History tab and sees who changed it, when and why, and what each change added and removed. The history comes from the project's Git repository. The command line, the API and MCP give the same data.

## Decisions

The user approved no mockup for this work and asked for the look to follow the wiki mockups already approved. The first eight decisions were made that way.

- **Two tabs, Page and History, are above the page's text,** in the look of the ticket drawer's Comments and History tabs, and the two share one component. The pencil and the three dots stay on the Page tab and are hidden on History. A History button among the page's actions was rejected, because a reader has no actions there.
- **The tab and the chosen commit are in the address as query values.** A reload, a shared link and Back keep them. State held only by the page was rejected.
- **At wide windows the commit list is on the left and the diff on the right,** and the outline and the backlinks are hidden. At 760 px and narrower a commit's diff takes the list's place with a Back button. A diff that opens under its row was rejected.
- **A commit row shows the subject, then the author, the relative time and the short hash.** The newest entry is chosen on wide windows and none on a phone.
- **The diff has one column** with old and new line numbers, a plus or minus sign and the theme's success and error tints. Long lines scroll inside it. A two-column diff and marks within a line were rejected.
- **The menus gain History after Copy file path,** in a tree row's menu and in the page's three-dots menu. A viewer without write access has it in the tree row's menu.
- **An author is shown by the name Git has,** with the existing avatar, which needs only a name. Email addresses are never sent to the browser, the API, the command line's JSON or MCP.
- **No unsaved edit is lost.** Opening History while an edit is open asks first, as any move does.
- **A page's history ends where the file came into the wiki.** A rename from outside `docs/wiki/`, a copy of another file, and a dotted file or folder are not followed. Following them would show a viewer the text of files the board does not serve.
- **The page's three-dots menu stays hidden from a viewer without write access,** as it is today. That viewer has the tab and the tree row's menu.
- **Refresh is always shown above the commit list.** A commit changes no file, so the board cannot tell that one was made.
- **The arrow keys choose a tab as they move,** as the drawer's tabs do.
- **A merge commit is listed only when the page differs from both of its parents,** and its diff is against the first parent. Listing every merge would repeat each branch's commits.

## User Stories

**US-1. As a teammate reading a wiki page**, _I want to open its history_, **so that** _I can tell who changed it, when and why_. Where: this ticket.

**US-2. As a reader of the history**, _I want to see what a commit changed_, **so that** _I know what an earlier version said_. Where: this ticket.

**US-3. As a writer who has not committed yet**, _I want to see my changes against the last commit_, **so that** _I can check them before committing_. Where: this ticket.

**US-4. As a reader of a page that was renamed**, _I want the commits from before the rename_, **so that** _the history does not start over_. Where: this ticket.

**US-5. As a reader on a phone or with a keyboard**, _I want to move through the history and back_, **so that** _I can read it without a mouse or a wide window_. Where: this ticket.

**US-6. As a developer or an AI agent**, _I want commands that list and show a page's commits_, **so that** _I can audit a page without a browser_. Where: this ticket.

**US-7. As a writer who made a mistake**, _I want to restore an earlier version_, **so that** _a bad edit is not final_. Where: N/A: out of scope. It is done with Git.

## Acceptance Criteria

### The tabs

- AC-1: While a wiki page is shown, the board shall offer the tabs Page and History above its text. (US-1)
- AC-2: When the reader chooses History, the board shall add `view=history` to the address, and remove it when they choose Page. (US-1, US-5)
- AC-3: When a commit is chosen, the board shall add `commit=` with its hash, or `uncommitted`, to the address. (US-2, US-5)
- AC-4: When an address with these values is loaded, or reached with Back, the board shall show that tab and that commit. (US-2, US-5)
- AC-5: While History is shown, the board shall hide the pencil, the three dots, the outline, the backlinks and the footer, and E shall do nothing. (US-1)
- AC-6: When a user chooses History in a tree row's menu or in the page's three-dots menu, the board shall open that page's History tab. (US-1, US-5)
- AC-7: If an edit with changes is open when History is opened, then the board shall ask before it drops the edit. (US-1)

### The list

- AC-8: The History tab shall list the commits of the current branch that changed the page, newest first, each with its subject, the author's avatar and name, the relative time and the short hash. (US-1)
- AC-9: The list shall hold at most 50 commits and offer Load more while there are older ones. (US-1)
- AC-10: If the page was renamed within the wiki, then the list shall go on with the commits from before, and the row of the rename shall read "Renamed from <path>". (US-4)
- AC-11: While the page has commits and its file differs from the last one, the first row shall be "Uncommitted changes". (US-3)
- AC-12: While the window is wider than 760 px and the address names no commit, the board shall show the diff of the first row. (US-2)
- AC-13: While the window is 760 px or narrower and the address names no commit, the board shall show the list alone. (US-5)

### The diff

- AC-14: When a commit is chosen, the board shall show its changes to the page as hunk headers, added lines, removed lines and unchanged lines around them, with old and new line numbers. (US-2)
- AC-15: The diff shall mark an added line with `+` and the success tint and a removed line with `-` and the error tint, with text at a contrast of at least 4.5:1 in every theme. (US-2)
- AC-16: When Uncommitted changes is chosen, the board shall show the file in the folder against the last commit, staged changes included. (US-3)
- AC-17: The diff shall show a commit's subject, author, time and short hash, with a button that copies the full hash. (US-2)
- AC-18: If a diff has no changed line, then the board shall show "No text changed". (US-2)
- AC-19: If git reports the file as binary, then the board shall show "This file is not text, so there is no diff to show." (US-2)
- AC-20: If a diff is longer than 2,000 lines or 512 KiB, then the board shall show its start and "Only the start of this diff is shown." (US-2)
- AC-21: Long lines shall scroll inside the diff, and the page shall not scroll sideways at 1440 px or 390 px. (US-5)

### Keyboard and screen readers

- AC-22: The tabs shall be one Tab stop with the `tablist`, `tab` and `tabpanel` roles and `aria-selected`, where Left, Right, Home and End move and choose. (US-5)
- AC-23: The commit list shall be one Tab stop, where Up, Down, Home and End move between rows and Enter or Space shows the diff. (US-5)
- AC-24: Each row's accessible name shall read "<author>, <date>, <subject>", followed by ", renamed from <path>" on a rename. (US-5)
- AC-25: When a row is activated, the focus shall move to the diff's heading, and Escape in the diff shall return it to the row. (US-5)
- AC-26: When the reader presses Back beside a diff on a narrow window, the board shall show the list with the focus on the row. (US-5)
- AC-27: The diff shall be a table with the caption "Changes to <path> in <short hash>" or "Uncommitted changes to <path>", and each changed line shall read "Added" or "Removed". (US-5)
- AC-28: When a list or a diff starts to load, the board shall announce "Loading history" or "Loading diff". (US-5)

### States

- AC-29: While the page has no commit, the History tab shall show "No history yet, this page has not been committed". (US-1)
- AC-30: If there is no `git` program or the wiki is in no repository, then the History tab shall show "History needs git" with "Install git, or open this folder in a git repository.", and the Page tab shall work as before. (US-1)
- AC-31: If a `git` call fails or takes more than 10 seconds, then the board shall show "Cannot load the history." or "Cannot load the diff.", the error's text and Retry. (US-1, US-2)
- AC-32: While the clone is shallow and the list ends at the oldest commit it holds, the list shall show "Older commits are not in this clone." (US-1)
- AC-33: When the page's file changes, the window regains focus, or the reader presses Refresh, the board shall load the history again and keep the chosen commit while it is listed. (US-1, US-3)
- AC-34: When the open page is deleted on disk while History is shown, the board shall keep the history under a banner "This page was deleted" with "Its history is shown up to the last commit." (US-1)
- AC-35: While the viewer has no write access, the History tab and the tree row's History item shall work as for a writer. (US-1)

### Command line, API and MCP

- AC-36: When `diskette wiki history PAGE [--limit N]` runs, diskette shall print the uncommitted row and the commits the board lists, newest first. (US-6)
- AC-37: When `diskette wiki diff PAGE SHA` runs, with a commit hash of at least 4 characters or `uncommitted`, diskette shall print the diff. (US-6)
- AC-38: The server shall answer `GET /api/v1/wiki/history?page=&limit=&before=` and `GET /api/v1/wiki/diff?page=&sha=` with the JSON that `--json` prints. (US-6)
- AC-39: When an agent calls `wiki_history` with a page, the MCP server shall answer as the API does, with the diff too when `sha` is given. (US-6)
- AC-40: No answer of the command line's JSON, the API or MCP shall hold an email address that Git records for an author or a committer. (US-1, US-6)

### Safety and documentation

- AC-41: If a `sha` or `before` value is not 4 to 64 hexadecimal characters or `uncommitted` where allowed, then diskette shall refuse it without passing it to `git`. (US-6)
- AC-42: Reading history shall run no program named by `diff.external`, a textconv driver, `core.pager` or `core.fsmonitor`, contact no remote and write nothing in the repository. (US-1, US-6)
- AC-43: The `--help` of both commands and the Wiki folder section of the ticket files guide shall say what History shows and that it needs Git. (US-6)

## Design

### What is read

Three reads, all of the current branch of the repository that holds the page's file. A wiki folder that is a submodule reads the submodule's history. A repository whose root is above the project is read the same way. A symlinked page reads the history of the file it points to inside the wiki.

The list comes from `git log --follow` of the file's path. A diff comes from comparing a listed commit with its first parent, or with nothing for the first commit. Uncommitted changes come from comparing `HEAD` with the file. Run with git 2.43.0:

| Case | What git does | What diskette does |
|---|---|---|
| Rename | the entry is `R100 old new`, and older entries use the old path | follows it inside the wiki, and compares both paths |
| `--follow` from a commit before a rename, with the new path | prints nothing | never starts the log at a given commit. `before` and `sha` are matched against the output |
| Copy | `C100 source new`, and the log goes on with the source | ends the history at that commit |
| Clean merge | left out by default | left out |
| Merge where the page differs from both parents | listed with `--diff-merges=c` | listed |
| Deleted and created again | `A`, `D`, `A` | lists all three |
| Shallow clone | the oldest commit looks like the one that added the file | adds the note of AC-32 |
| New, ignored or staged only | no entry | "No history yet" |
| Folder in a superproject's submodule | no entry from the superproject | runs git in the file's folder |
| Partial clone missing a file | fetches it, unless transports are refused | refuses, and shows git's error |

A page renamed but not yet committed has no commit under its new name, so it shows "No history yet" until the commit.

### Running git

Every call has `--no-pager`, `--no-optional-locks`, `--literal-pathspecs`, and configuration values that turn off `core.fsmonitor`, quoted paths and `diff.suppressBlankEmpty`. A log or diff turns off color, external diffs, textconv and signature output, and fixes the context, the algorithm and the encoding. Output is read with `-z`. The environment drops every `GIT_` variable except the four that only say where configuration is and where to stop searching, and sets the C locale, no prompt, no lazy fetch and no transport.

A commit hash from a client is checked as hexadecimal and then compared with the hashes of the page's own history. Only the full hash that git printed is passed back to git. A commit that did not change the page is "not found".

One request has 10 seconds for all of its calls, at most 4 `git` processes run at once, and a diff is cut at 2,000 lines or 512 KiB. The server does not hold its lock while git runs, so other requests are answered meanwhile.

A diff against the working file runs the repository's own clean filters, such as Git LFS, as `git status` does.

### What a viewer without write access can make the server do

A `GET` of either route makes the server start `git` to read the history of one Markdown path inside the wiki, within the limits above. It can read every version of a page that was committed, removed lines included, and the history of a page that was deleted, when its name is known. It cannot name a revision, a path outside the wiki or a path through a symlinked folder, and it can change nothing. On a board bound to a network address this is new reach: text removed from a page stays readable there.

### The data

`GET /api/v1/wiki/history` answers:

```json
{"page":"work/onboarding","git":true,"uncommitted":false,"commits":[{"sha":"…","short":"1a2b3c4","author":"Sam Lee","date":"2026-12-29T09:14:02+08:00","subject":"docs: add the laptop steps","renamed_from":"work/setup"}],"more":false,"shallow":false}
```

`GET /api/v1/wiki/diff` answers:

```json
{"page":"work/onboarding","sha":"…","commit":{"…":"…"},"binary":false,"truncated":false,"lines":[{"kind":"hunk","text":"@@ -1,3 +1,4 @@"},{"kind":"context","old":1,"new":1,"text":"# Onboarding"},{"kind":"del","old":2,"text":"Old"},{"kind":"add","new":2,"text":"New"}]}
```

`commit` is left out for `uncommitted`. `renamed_from` is in both a row and a diff's commit. `limit` is 50 when left out and from 1 to 500. `before` is the hash of the last row already held.

| Case | Status | Message |
|---|---|---|
| No file and no commit for the page | 404 | Page not found: <page> |
| A path the wiki does not allow | 422 | Page path is not allowed |
| Bad `limit` | 422 | limit must be a number from 1 to 500 |
| Bad hash | 422 | Not a commit hash: <value> |
| Hash not in the page's history | 404 | No commit <value> in this page's history |
| `diff` of a page with no commit | 404 | No history yet, this page has not been committed |
| `diff` without git | 422 | History needs git |
| A `git` call fails | 500 | git: <git's own message> |
| Over 10 seconds | 500 | git did not answer within 10 seconds |

`history` without git answers 200 with `git` false.

### Command line and MCP

`diskette wiki history` prints the columns COMMIT, DATE, AUTHOR and SUBJECT. The uncommitted row has `uncommitted` as its commit. A rename's subject is followed by ` (renamed from <path>)`. With nothing to list it prints "No history yet, this page has not been committed", or "History needs git. Install git, or open this folder in a git repository.", and exits 0. It adds "Older commits are left out. Raise --limit to see them." or "Older commits are not in this clone." when they apply.

`diskette wiki diff` prints the hunk headers and the lines, each with `+`, `-` or a space, colored on a terminal. It prints the three sentences of AC-18 to AC-20 in the same cases.

`wiki_history` takes `page`, `limit`, `before` and `sha`, is marked read only, and answers with the history object, with `diff` added when `sha` is given.

### The board

`TabList` is the shared tab row, taken from `TicketActivityTabs`, which uses it.

The History tab takes the whole column under the tabs. It has the page's title as its heading, then the list and the diff, each scrolling on its own, the list 320 px wide. A row has the subject on one line, the avatar, author, time and short hash on the next, and "Renamed from <path>" under them. The chosen row is filled with the accent tint and has `aria-current`. Refresh is above the list and Load more under it. After Load more, the focus goes to the first new row.

The list and the diff show skeleton lines while they load. Returning to the Page tab shows the page from its top. History is offered for a page, a README and the home page, and not for the sidebar or the footer, which the command line can still read.

There is no setting, no key and no action on several pages. History code loads when the tab is first opened, so the board's first load does not grow.

### Tests

Go tests cover the reads, because a wrong one shows another file's text: renames with paging, the end of the history at the wiki's edge and at a copy, refused hashes and paths, and a repository whose configuration names programs to run. One board test covers the question asked when History is opened over a changed edit. The MCP tool list gains `wiki_history`.

## Verification Plan

### VP-1: Reading is safe (covers AC-40, AC-41, AC-42)

- **Preconditions:** a scratch repository whose configuration sets an external diff, a textconv driver, a pager and a file system monitor that each write a marker file.
- **Expectations:** history reads only the page and runs nothing.
- **Verified when:** the domain tests pass, the API gives each status in the Design's table, no marker file appears, `git status` is unchanged and no answer holds an email address.

### VP-2: Command line, API and MCP (covers AC-36, AC-37, AC-38, AC-39, AC-43)

- **Preconditions:** a scratch project with a renamed page, an uncommitted change and a built diskette.
- **Expectations:** the three give the same commits and lines.
- **Verified when:** the list and the diff of a commit and of `uncommitted` agree across the three, `--limit` cuts the list, and the help and the guide say what History shows.

### VP-3: Tabs and address (covers AC-1 to AC-7)

- **Preconditions:** the board on the scratch project in Chrome at 1440 px.
- **Expectations:** the tab and the commit survive a reload, a new window and Back, and no edit is lost.
- **Verified when:** each criterion holds, and choosing History from the tree while a changed edit is open asks first and keeps the edit on Keep editing.

### VP-4: List and diff (covers AC-8 to AC-21)

- **Preconditions:** a page with more than 50 commits, a rename, a long line, a binary change and a diff over 2,000 lines, at 1440 px and 390 px, in the light, dark and retro themes.
- **Expectations:** the list and the diff match the Git history.
- **Verified when:** each row and line agrees with `git log` and `git diff`, the tints keep 4.5:1 and the page does not scroll sideways.

### VP-5: Keyboard and screen readers (covers AC-22 to AC-28)

- **Preconditions:** the same board.
- **Expectations:** History works without a mouse.
- **Verified when:** each key moves as stated, the focus is where each criterion says, and the accessibility tree has the stated names, caption and announcements.

### VP-6: States (covers AC-29 to AC-35)

- **Preconditions:** a new page, a project with no repository, a shallow clone, a board started with no `git` on its path, and the board over a network address without `--allow-writes`.
- **Expectations:** every state says what it is and the page stays readable.
- **Verified when:** each message shows as stated, a commit made in a terminal appears after Refresh, and a deletion on disk keeps the history under its banner.

## Amendments

None yet.
