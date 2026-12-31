---
publish: true
---

# Linking pages

A page or a ticket can be linked by its name, inside double brackets. These links work in wiki pages, the sidebar and the footer, and in a ticket's description, comments and documents. A page is found by its file name, so the link keeps working after the page moves to another folder.

## Forms

| Link | What it shows and opens |
|---|---|
| `[[Name]]` | the page whose file is `Name.md`, shown as `Name` |
| `[[Name\|label]]` | the same page, shown as `label` |
| `[[Name#heading]]` | the page, at that heading |
| `[[#heading]]` | that heading in the same text |
| `[[ABC-0001]]` | the ticket, shown as its code and title, and opened in the drawer |

A label works with every form. `[[...]]` stays plain text inside code, an HTML comment or the text of a Markdown link, after `!` or `\`, and right before `(`.

## Finding a page or a ticket

Typing `[[` in an editor of the board opens a list of pages and tickets. The letters typed after it narrow the list by title, path or code. The arrow keys move through the list, Enter or Tab picks, and Escape closes it.

A picked ticket is written as `[[ABC-0001]]`. A picked page is linked by its name, with its title as the label when the two differ. When another page has the same file name and `[[name]]` would open that one, the pick is a Markdown link.

## How a name is found

- The case of a name does not matter, and a space matches a hyphen: `[[Release notes]]` finds `release-notes.md`.
- Underscores and `.md` are part of the name.
- A link holds a file name without folders, so `[[folder/name]]` stays plain text. A folder's name does not find its `README.md`.
- When several pages have the name, the one in the folder of the linking page wins, then the one with the fewest folders, then the first in path order. A link from a ticket has no folder.
- A ticket's code opens that ticket, even when a page has the same name.
- A heading is written as it reads on the page. When two headings are the same, `#heading-1` reaches the second.

To check what a link opens, run `diskette wiki resolve`, with `--from` for the page the link is on:

```
diskette wiki resolve "Components#Props" --from coding/home
```

## Renaming a page

Renaming a page rewrites the links to it. Relative Markdown links follow every rename and move. A double-bracket link changes only when the file's name changes, and diskette lists any link that then opens another page.

The page's heading follows the new name when it is the old name in words: renaming `work/first-week` to `work/first-month` turns `# First week` into `# First month`. Any other heading stays as written. The heading also stays when the page becomes a `README`, when a section of the page has the old or the new heading as its own, and when it is underlined with `===`. A link to the old heading, such as `[[First month#First week]]`, then opens the top of the page.

Rename in diskette: a rename made with Git or a file manager rewrites nothing.

```
diskette wiki rename work/onboarding team/onboarding
```

## Tables

A `|` ends a table cell, so in a table the pipe of a link is written `\|`. Without the backslash the link is split over two cells and stays plain text.

```
| Topic | Page |
|---|---|
| Buttons | [[Components\|the components]] |
```

## Missing links

A link to a page that does not exist is shown in red with a dashed underline. If you can write to the board, pressing it opens the New page dialog with the name filled in. A code of one of the project's keys that no ticket has is marked the same way, and pressing it does nothing.

## Other editors

Markdown links are the portable form: GitHub and VS Code show double brackets as text. The published copy of this wiki turns each link to a published page into a Markdown link.
