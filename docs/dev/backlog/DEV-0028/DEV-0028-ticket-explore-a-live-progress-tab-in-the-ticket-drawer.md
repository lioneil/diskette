---
title: Explore a live progress tab in the ticket drawer
type: task
priority: Low
reporter: lioneil
created: 2026-10-29T11:16:41+08:00
updated: 2026-10-29T11:16:41+08:00
rank: 49152
---

Find out whether the ticket drawer should show an agent's working progress as a tab beside the ticket's content, updating live while the work runs. Agents executing a plan keep a progress ledger and per-task reports (today in the gitignored `docs/sdd/<CODE>-progress.md` and `docs/sdd/<CODE>-*-report.md`, and in some tickets as tracked files under `<CODE>/progress/`, such as DEV-0004's `progress/sdd/`), and the only way to follow them is to open the files by hand. A tab that renders the ledger and refreshes on each file change would turn the drawer into a place to watch a ticket being built. Questions to answer: which files count as a ticket's progress and how the server finds them (a naming rule, a `progress/` folder, or a front matter key); whether the file watcher behind live updates sees gitignored files and how often a busy ledger may refresh; how a tab strip fits the drawer next to the outline rail and the documents list; whether reports and review diffs belong in the tab or only the ledger; and what an agent working under another tracker would need to write for the tab to show it.

**Done when:** a wiki page under `docs/wiki/` answers those questions with a recommendation (build it, build a smaller version, or leave it), and a follow-up feature ticket exists if the recommendation is to build.
