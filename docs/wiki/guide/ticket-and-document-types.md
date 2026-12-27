---
publish: true
---

# Ticket and document types

A ticket has a type, which says what kind of work it is. It can also have documents, such as a spec and a plan, which hold the details that are too long for the ticket. This page explains the types that Diskette supports and when to use each one.

## Ticket types

| Type | Use it for | Its template asks for |
|---|---|---|
| `feature` | something a user can do after the work that they could not do before | the goal as a user story, the need, the business value and what is out of scope |
| `task` | work that changes nothing a user can see, such as an upgrade or a cleanup | a summary, the impact, the approach and when it is done |
| `bug` | something that does not work as it should | the steps to reproduce, the current result and the expected result |
| `epic` | a goal that needs several tickets | the outcome, the business value, when it is done and the scope |

`feature` is the default. To choose another type:

```bash
diskette new "Fix the login redirect" --type bug
```

An epic groups other tickets, which name it as their parent. It cannot join a sprint or have a parent of its own, and its column follows its tickets.

## Document types

A document is a markdown file in the folder of its ticket. Diskette calls its type a kind, and a ticket has at most one document of each kind.

| Kind | Question it answers | Starts with |
|---|---|---|
| `spec` | What should be built, and how do we know that it works? | a skeleton |
| `plan` | How will it be built, and in what order? | a skeleton, with a different one for a bug |
| `progress` | Where is the work now? | the title only, and it stays out of git |
| any other word | whatever your team needs, such as `analysis` or `design` | the title only |

Documents are optional. A small task often needs only the ticket, while a larger feature is easier to review with a spec and a plan. Diskette does not check that a document exists before you move a ticket.

### Spec

A spec describes the behavior of a feature before it is built. It is the reference when someone asks what the feature should do. The skeleton has these sections:

- **Decisions:** what was chosen, and which option was rejected.
- **User Stories:** who needs the feature and why, numbered `US-1`, `US-2` and so on.
- **Acceptance Criteria:** the statements that must be true, numbered `AC-1`, `AC-2` and so on.
- **Design:** the parts of the solution and how they work together.
- **Verification Plan:** how each criterion is checked, numbered `VP-1`, `VP-2` and so on.
- **Amendments:** the changes made to the spec after it was agreed.

The numbers let a plan or a comment point at one criterion.

### Plan

A plan describes the steps that build the work, for the person or the agent who will do it. The skeleton has these sections:

- **Global constraints:** the rules that apply to every step.
- **Code grounding:** the files to create, change and test.
- **Traceability:** which task covers which story and criterion of the spec.
- **Phases and tasks:** the steps as checkboxes, with the tests of each phase.
- **User Testing Guide:** the steps a person follows to try the result.

The plan of a bug is shorter. It has the expected behavior, the files, the root cause, the fix and the checks that prove it.

### Progress

Progress notes are for the person or the agent doing the work, and can be rough. The kind is listed under `local_kinds` in [`config.yml`](configuration.md), so its files stay on your computer. You can add other kinds to that list.

## Add a document

From the command line, give the code of the ticket and the kind:

```bash
diskette doc DEV-0001 spec
```

The command creates the file and prints its path. If the ticket already has a document of that kind, it prints the path of that one.

On the board, open the ticket and select **Add** beside Documents. The spec and the plan are offered first, then the other kinds your project uses, and you can type a new one.

An agent writes a document with the `doc_write` tool, see [AI agents and MCP](ai-agents-and-mcp.md).

A new kind is one lowercase word of letters and digits that starts with a letter. `ticket`, `comment` and `history` are reserved.

## Change the types

The ticket types are the `types` list in [`config.yml`](configuration.md). A type you add starts with an empty body until you give it a template.

Your own templates replace the built-in ones:

| File | Used for |
|---|---|
| `.diskette/templates/<type>.md` | a new ticket of that type |
| `.diskette/templates/docs/spec.md` | a new spec |
| `.diskette/templates/docs/plan.md` | a new plan |
| `.diskette/templates/docs/plan-bug.md` | the plan of a bug |

[Ticket files](ticket-files.md) explains the names of the files and the front matter of a ticket.
