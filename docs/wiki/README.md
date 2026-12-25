# Wiki — living documentation

How this project's subsystems actually work, for future sessions to grasp behavior
without re-reading the code. Add an entry when work ships a new subsystem, a
non-obvious architectural decision, or a feature whose behavior isn't self-evident.
Routine bugfixes and renames don't need one.

One file per subsystem/feature, e.g. `export-pipeline.md`, `auth.md`, `theming.md`.

## Publishing

Only pages with `publish: true` in their front matter go to the GitHub wiki, on a push to `main`. A page's name there is its first heading, and its links to other pages are rewritten to the published addresses. Write each link as `[text](page.md)`, because reference links and HTML links are published as they are.
