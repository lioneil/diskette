# Show an epic's tickets and progress in its ticket drawer

**Goal:** <!-- one sentence: what this builds -->

**Architecture:** <!-- two or three sentences: the approach -->

**Tech stack:** <!-- the key libraries and tools -->

## Global constraints

- <!-- a project-wide rule copied from the spec, one per line -->

## Code grounding

<!-- Under each Create or Modify line, write the result of every check in CLAUDE.md's "Code grounding" that applies, each naming the existing file and function it mirrors. Leave out a check that cannot apply. -->

- Create: <path>: <!-- its one-line responsibility -->
  - Props: <!-- the factories in web/src/props/ it spreads, with the options passed in their argument, and the shared props it passes through to what it wraps -->
  - Reuse: <!-- the existing unit that does the job or the closest one, file and function; why a new one is needed -->
  - Tier and composition: <!-- atom, molecule, container or page; the atoms and containers it is made of -->
  - Classes: <!-- its classes, each searched in web/src -->
  - Events and docs: <!-- the emits and their call-signature @type; JSDoc on props and composables -->
  - Composable state: <!-- module-level state, detached effectScope, onScopeDispose, and the composable it mirrors -->
  - Storage: <!-- the PREFERENCES key and what restore does with unreadable data -->
  - Icons: <!-- the existing icon used, or the new Lucide icon -->
  - Shared defaults: <!-- the callers of a changed default or signature -->
  - Tests: <!-- the test file it extends or adds, and core or peripheral -->
  - Layers: <!-- the server, API, CLI, MCP and web parts that change, and the function that does the job for each that does not -->
- Modify: <path>: <!-- the function and what changes -->
  - <!-- the same checks as a Create line, each that applies -->
- Test: <path>: <!-- what it proves -->

## Traceability

<!-- one row per "this ticket" story in the spec; delete the section when there is no spec -->

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 | VP-1 | <!-- the task and the test file --> |

## Phase 1: <shippable slice>

<!-- one or two sentences: what this slice delivers and why it can be tested on its own -->

### Task 1: <component>

**Kind:** <!-- core or peripheral, with a one-line reason when the files do not make it obvious -->
**Breaking cases:** <!-- one or two cases, each naming the failure it targets -->

**Files:**

- Create: <path>
- Test: <path>

**Interfaces:**

- Consumes: <!-- the signatures it depends on, restated -->
- Produces: <!-- the signatures it adds -->

- [ ] **Step 1: Write the failing test.** <!-- the test's name and its key assertion -->
- [ ] **Step 2: Run it, watch it fail.** <!-- the command, and the assertion that fails -->
- [ ] **Step 3: Implement.** <!-- the file, the rule it follows, the file it mirrors -->
- [ ] **Step 4: Run it, watch it pass.** <!-- the command -->
- [ ] **Step 5: Commit.** <!-- the Conventional Commits subject -->

### Testing

- [ ] **Unit** · <!-- the test file and its cases, or N/A with the reason -->
- [ ] **Feature** · <!-- the test file and its cases, or N/A with the reason -->
- [ ] **Verification** · <!-- the spec's VP-N items this phase proves, or the ticket's Done when items -->

##### Manual *(covers VP-1)*

1. <!-- one action per line with real values, each expected result as its own step, cleanup last -->

## User Testing Guide

*Needs you: <!-- the steps only the user can perform, or nothing -->*

### Setup

1. <!-- a prerequisite, written so the user can run it again -->

### Walkthrough *(covers VP-1)*

1. <!-- the spec's stories in order, with real values -->

### Cleanup

1. <!-- the command that undoes the setup -->
