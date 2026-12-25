---
publish: true
---

# Spec-driven development

Spec-driven development means that you agree on what the software should do, in writing, before anyone builds it. The spec is then the reference for the plan, the code, the tests and the review. This page explains how to work this way with Diskette. It is optional, and Diskette does not enforce it.

## Why write the spec first

**A misunderstanding is cheaper to fix in a document.** Changing a sentence takes a minute. Changing a finished feature means new code, new tests and another review.

**An AI agent builds what it is told.** An agent fills each gap in a request with a guess, and the result can look correct while it does the wrong thing. A spec leaves fewer gaps, and it is still there when a new session starts with no memory of the last one.

**The review has something to check against.** Without a spec, a reviewer can only say whether the code looks right. With one, they can go through the criteria and say which ones hold.

The trade-off is time at the start. You write and review a document before you see anything work, and you have to keep it correct when the behavior changes.

## The steps

| Step | What you write | Where it is |
|---|---|---|
| 1. Describe the need | the goal, who it is for and what is out of scope | the ticket |
| 2. Agree on the behavior | the stories, the acceptance criteria and how to check them | the spec |
| 3. Decide how to build it | the files, the tasks and the tests | the plan |
| 4. Build it | the code, one task at a time | your code branch |
| 5. Check it | the result of each check in the verification plan | the plan |
| 6. Review it | the approval, or what has to change | the comments of the ticket |

[Ticket and document types](ticket-and-document-types.md) lists the sections of a spec and a plan.

### 1. Describe the need

Start with a ticket. It says what is missing and why it matters, and leaves the solution open:

```bash
diskette new "Export a note to PDF" --type feature
```

### 2. Agree on the behavior

Add a spec to the ticket and fill in its sections:

```bash
diskette doc DEV-0001 spec
```

The acceptance criteria are the most important part. Each one describes a single behavior that is either true or false:

| Hard to check | Easy to check |
|---|---|
| Exporting should be fast | When the user exports a note of 10 pages, the system shall save the PDF within 3 seconds |
| Handle errors properly | If the folder is read-only, then the system shall show "Cannot save to this folder" and keep the note open |

The examples on the right follow EARS, a small set of sentence patterns for requirements. The skeleton suggests it, and any wording works if two people would check it the same way.

Have someone read the spec before the build starts. This is the cheapest review of the whole process.

The sample below is a complete spec for this ticket, in a made-up notes app.

<details><summary>Sample spec: Export a note to PDF</summary>

```markdown
# Export a note to PDF

A user can save the open note as a PDF file, to share it with someone who does not use the app.

## Decisions

- **Export one note at a time.** Exporting a whole notebook was rejected for now, because nobody has asked for it.
- **Ask for the folder every time.** A default folder was rejected, because users share notes from different places.

## User Stories

**US-1. As a note writer**, _I want to save a note as a PDF_, **so that** _I can send it to a client_. Where: this ticket.

**US-2. As a note writer**, _I want to know why an export failed_, **so that** _I can choose another folder_. Where: this ticket.

## Acceptance Criteria

- AC-1: When the user selects Export to PDF and chooses a folder, the system shall save the note there as `<note title>.pdf`. (US-1)
- AC-2: When the user exports a note of 10 pages, the system shall save the PDF within 3 seconds. (US-1)
- AC-3: If the folder is read-only, then the system shall show "Cannot save to this folder" and keep the note open. (US-2)
- AC-4: If the folder already has a file with that name, then the system shall add a number to the new name. (US-1)

## Design

### Export menu item

Export to PDF is in the File menu, and is disabled when no note is open. It opens the folder picker and passes the folder to the exporter.

### PDF exporter

The exporter takes a note and a folder. It returns the path of the new file, or an error when it cannot write there.

## Verification Plan

### VP-1: Save a note (covers AC-1, AC-2, AC-4)

- **Preconditions:** a note of 10 pages named "Trip plan" is open, and the chosen folder is empty.
- **Expectations:** the first export creates `Trip plan.pdf`, and the second creates `Trip plan (2).pdf`.
- **Verified when:** both files open with all 10 pages, and each export took 3 seconds or less.

### VP-2: Refuse a read-only folder (covers AC-3)

- **Preconditions:** a note is open, and the chosen folder is read-only.
- **Expectations:** the message "Cannot save to this folder" appears.
- **Verified when:** the message is shown, the note is still open, and the folder has no new file.

## Amendments

- 2026-03-12, implementation: AC-4 added. The first version replaced the older file without asking.
```

</details>

### 3. Decide how to build it

Once the spec is agreed, add a plan:

```bash
diskette doc DEV-0001 plan
```

The spec says what, and the plan says how. A plan can change freely while the work goes on, as long as the result still meets the spec. Its traceability table shows which task covers each criterion, so a criterion that nobody planned for is easy to find.

The sample below is the plan for the same ticket.

<details><summary>Sample plan: Export a note to PDF</summary>

```markdown
# Export a note to PDF

**Goal:** Save the open note as a PDF in a folder the user chooses.

**Architecture:** A menu item asks for the folder and calls an exporter. The exporter draws the PDF and writes the file.

**Tech stack:** JavaScript, and the PDF library the app already uses for printing.

## Global constraints

- An export never replaces an existing file.
- An export of 10 pages takes 3 seconds or less.

## Code grounding

- Create: `src/export/exportPdf.js`: draws the PDF and writes the file.
- Modify: `src/menu/fileMenu.js`: `fileMenuItems` gets the Export to PDF item.
- Test: `tests/exportPdf.test.js`: the file name, the numbering and the read-only folder.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-4 | VP-1 | Tasks 1 and 2, `tests/exportPdf.test.js` |
| US-2 | AC-3 | VP-2 | Tasks 1 and 2, `tests/exportPdf.test.js` |

## Phase 1: Export from the File menu

The exporter comes first, because it can be tested without the menu.

### Task 1: PDF exporter

**Kind:** core
**Breaking cases:** a second export of the same note, which could replace the first file; a read-only folder.

**Files:**

- Create: `src/export/exportPdf.js`
- Test: `tests/exportPdf.test.js`

**Interfaces:**

- Consumes: `renderPdf(note)`, which returns the bytes of the PDF
- Produces: `exportPdf(note, folder)`, which returns the path of the new file or throws `FolderReadOnlyError`

- [ ] **Step 1: Write the failing tests.** One for the file name, one for the numbering and one for the read-only folder.
- [ ] **Step 2: Run them, watch them fail.** `npm test -- exportPdf`
- [ ] **Step 3: Implement.** Write the file under the first name that is free.
- [ ] **Step 4: Run them, watch them pass.** `npm test -- exportPdf`
- [ ] **Step 5: Commit.** `feat: export a note as a PDF file`

### Task 2: Export menu item

**Kind:** peripheral
**Breaking cases:** the menu is opened with no note open.

**Files:**

- Modify: `src/menu/fileMenu.js`

**Interfaces:**

- Consumes: `exportPdf(note, folder)`
- Produces: the Export to PDF item in the File menu

- [ ] **Step 1: Implement.** Add the item, open the folder picker and show the message when the folder is read-only.
- [ ] **Step 2: Try it in the app.** The item is disabled when no note is open.
- [ ] **Step 3: Commit.** `feat: add Export to PDF to the File menu`

### Testing

- [ ] **Unit** · `tests/exportPdf.test.js`: the file name, the numbering and the read-only folder.
- [ ] **Feature** · N/A: the walkthrough below covers the menu.
- [ ] **Verification** · VP-1 and VP-2

## User Testing Guide

*Needs you: nothing*

### Setup

1. Create a note named "Trip plan" with 10 pages of text.
2. Create an empty folder named `exports`, and a read-only folder named `locked`.

### Walkthrough *(covers VP-1, VP-2)*

1. Open "Trip plan", select File, then Export to PDF, and choose `exports`.
2. Expect `Trip plan.pdf` in the folder within 3 seconds, with all 10 pages.
3. Export it to `exports` again, and expect a second file named `Trip plan (2).pdf`.
4. Export it to `locked`, and expect "Cannot save to this folder" with the note still open.
5. Close the note, open the File menu, and expect Export to PDF to be disabled.

### Cleanup

1. Delete the note and both folders.
```

</details>

### 4. Build it

Move the ticket when the work starts:

```bash
diskette move DEV-0001 in-progress
```

Tick the checkboxes of the plan as the tasks are finished. Another person or a new agent session can then continue from the files.

### 5. Check it

Go through the verification plan of the spec and try each item on the running software. Passing tests are part of this, and they do not replace it: a test suite can pass while a criterion is missing.

When every item holds, move the ticket to review:

```bash
diskette move DEV-0001 review
```

### 6. Review it

The reviewer follows the User Testing Guide in the plan and compares the result with the spec. After the approval, close the ticket:

```bash
diskette move DEV-0001 done
```

## When the spec is wrong

You will learn things during the build that the spec did not foresee. When the behavior has to change:

1. Change the criterion in the spec, and keep its number.
2. Add a line under Amendments with the date, the change and the reason.
3. Change the code.

The order matters. If the code changes first, the spec no longer describes the software, and the next person who relies on it is misled.

## Work with an agent

The documents are files in your repository, so an agent reads the same spec as you do. Connect it as [AI agents and MCP](ai-agents-and-mcp.md) describes, and then:

1. Ask the agent to write the spec of a ticket, and to list its open questions.
2. Answer the questions and correct the spec yourself. This is where your knowledge of the product counts the most.
3. Ask for the plan, and then for the code.
4. Ask the agent to check each item of the verification plan and to report what it saw.
5. Follow the User Testing Guide yourself before you approve.

Diskette does not stop an agent from starting without a spec. If you want that rule, write it in the instructions file of your agent, such as `CLAUDE.md` or `AGENTS.md`.

## When to skip the spec

Use as much of this as the work needs:

| Work | Ticket | Spec | Plan |
|---|---|---|---|
| a typo, a rename or a version bump | optional | no | no |
| a bug with a clear cause | yes | no, unless the correct behavior is in doubt | optional |
| a task with no visible change | yes | no | when it has several steps |
| a small feature | yes | the criteria can be in the ticket | optional |
| a larger feature, or one that several people build | yes | yes | yes |

A spec is worth writing when two people could read the ticket and build different things.
