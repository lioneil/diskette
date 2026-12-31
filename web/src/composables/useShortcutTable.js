// Every keyboard shortcut on the board, as data. The Keyboard shortcuts modal lists them from here and the key handlers
// look them up here, so the list always says what the keys do. Each group has a scope and a title. Each row has the
// keys the modal shows ('Mod' is Ctrl, or the Command key on a Mac; 'to' is a word between two keys), its label, and
// write: true when it changes tickets or wiki pages, so a board without write access leaves it out, and sprint: true when it
// belongs to sprints, so a project that uses no sprints leaves it out (a group with sprint: true is left out with all
// its rows). A row with offLabel shows that label while sprints are off. A row that a handler runs also has key, the
// KeyboardEvent.key that runs it (lowercase in a chord with Mod), mod and shift for a chord (shift on a row without
// mod needs Shift held with a plain key such as an arrow), and the name of its action. Rows without an action are run by the board's own listeners and are listed for the modal only. A row with a
// sequence (two keys, such as ['g', 'p']) is run by useShortcuts when the second key follows the first within a short
// window.
const GROUPS = [
  {
    scope: 'board',
    title: 'On the board',
    rows: [
      { keys: ['Mod', 'P'], label: 'Search tickets', key: 'p', mod: true, action: 'search' },
      { keys: ['Mod', 'Shift', 'P'], label: 'Run a command', key: 'p', mod: true, shift: true, action: 'command' },
      { keys: ['Mod', ','], label: 'Open settings', key: ',', mod: true, action: 'settings' },
      {
        keys: ['/'],
        label: 'Filter the board, the Planning page or the Tickets page',
        offLabel: 'Filter the board or the Tickets page',
      },
      {
        keys: ['Esc'],
        label: 'Clear the filter on the board, the Planning page or the Tickets page',
        offLabel: 'Clear the filter on the board or the Tickets page',
      },
      { keys: ['c'], label: 'New ticket', key: 'c', action: 'newTicket', write: true },
      { keys: ['←', '↑', '↓', '→'], label: 'Move between cards' },
      { keys: ['Alt', '←', '↑', '↓', '→'], label: 'Move the focused card', write: true },
      { keys: ['Menu', 'or', 'Shift', 'F10'], label: "Open the focused card's or lane's menu" },
      { keys: ['Enter'], label: 'Open the focused ticket' },
      { keys: ['Esc'], label: 'Close the ticket or a dialog' },
      { keys: ['['], label: 'Toggle the sidebar', key: '[', action: 'sidebar' },
      { keys: ['?'], label: 'Show this list', key: '?', action: 'shortcuts' },
    ],
  },
  {
    scope: 'go',
    title: 'Go to',
    rows: [
      { keys: ['G', 'then', 'P'], label: 'Open Planning', sequence: ['g', 'p'], action: 'planning', sprint: true },
      { keys: ['G', 'then', 'T'], label: 'Open Tickets', sequence: ['g', 't'], action: 'tickets' },
      { keys: ['G', 'then', 'B'], label: 'Open the board', sequence: ['g', 'b'], action: 'board' },
      { keys: ['G', 'then', 'W'], label: 'Open the wiki', sequence: ['g', 'w'], action: 'wiki' },
    ],
  },
  {
    scope: 'planning',
    title: 'On the Planning page',
    sprint: true,
    rows: [
      { keys: ['N'], label: 'Plan a sprint', key: 'n', action: 'planSprint', write: true },
      { keys: ['Shift', 'N'], label: 'New epic', key: 'N', action: 'newEpic', write: true },
      { keys: ['Shift', 'F'], label: 'Search the epics', key: 'F', action: 'searchEpics' },
      { keys: ['Alt', '↑', '↓'], label: 'Move the focused ticket within its group', write: true },
      // Escape runs with a listener the drag adds on the window, so it has no action here.
      { keys: ['Esc'], label: 'Cancel a drag', write: true },
    ],
  },
  {
    scope: 'wiki',
    title: 'On a wiki page',
    rows: [
      { keys: ['E'], label: 'Edit the page', key: 'e', action: 'edit', write: true },
      { keys: ['N'], label: 'New page', key: 'n', action: 'newPage', write: true },
      { keys: ['F2'], label: 'Rename page', key: 'F2', action: 'rename', write: true },
    ],
  },
  {
    scope: 'selection',
    title: 'Selection',
    rows: [
      { keys: ['X'], label: 'Toggle the focused ticket', key: 'x', action: 'toggle', write: true },
      {
        keys: ['Shift', '↑', '↓'],
        label: 'Extend the selection',
        key: /^Arrow(Up|Down)$/,
        shift: true,
        action: 'extend',
        write: true,
      },
      {
        keys: ['Mod', 'A'],
        label: "Select the lane's or the group's tickets",
        offLabel: "Select the lane's tickets",
        key: 'a',
        mod: true,
        action: 'group',
        write: true,
      },
      // Escape runs with a capture listener on the board and on the Planning page, so it has no action here.
      { keys: ['Esc'], label: 'Clear the selection', write: true },
    ],
  },
  {
    scope: 'drawer',
    title: 'In the ticket drawer',
    rows: [
      { keys: ['J'], label: 'Open the next ticket in the column', key: 'j', action: 'next' },
      { keys: ['K'], label: 'Open the previous ticket in the column', key: 'k', action: 'previous' },
      { keys: ['R'], label: 'Read the spec', key: 'r', action: 'spec' },
      {
        keys: ['1', 'to', '9'],
        label: 'Read the document at that place in the list',
        key: /^[1-9]$/,
        action: 'document',
      },
      { keys: ['E'], label: 'Edit the description', key: 'e', action: 'edit', write: true },
      { keys: ['S'], label: 'Change the sprint', key: 's', action: 'sprint', write: true, sprint: true },
      { keys: ['Shift', 'E'], label: 'Change the epic', key: 'E', action: 'epic', write: true },
      { keys: ['T'], label: 'Change the type', key: 't', action: 'type', write: true },
      { keys: ['M'], label: 'Move to another column', key: 'm', action: 'move', write: true },
      { keys: ['A'], label: 'Change the assignee', key: 'a', action: 'assignee', write: true },
      { keys: ['P'], label: 'Change the priority', key: 'p', action: 'priority', write: true },
      { keys: ['L'], label: 'Edit the labels', key: 'l', action: 'labels', write: true },
      { keys: ['Y'], label: 'Copy the link', key: 'y', action: 'copyLink' },
      { keys: ['Shift', 'Y'], label: 'Copy the file path', key: 'Y', action: 'copyPath' },
      { keys: ['Shift', 'C'], label: 'New ticket in this epic', key: 'C', action: 'newTicketInEpic', write: true },
      { keys: ['.'], label: 'Open more actions', key: '.', action: 'more' },
      // Escape runs with the ticket drawer's own Escape handler, so it has no action here.
      { keys: ['Esc'], label: 'Close the document, then the ticket' },
    ],
  },
  {
    scope: 'writing',
    title: 'While writing',
    // The open editor handles these keys, so none has an action here.
    rows: [
      { keys: ['Mod', 'Enter'], label: 'Save the text or post the comment', write: true },
      { keys: ['Esc'], label: 'Cancel the edit', write: true },
      { keys: ['@'], label: 'Mention a team member', write: true },
      { keys: ['[['], label: 'Link to a page or a ticket', write: true },
    ],
  },
];

// Whether a key event is the row's key. A chord with Mod names its key in lowercase and must match Shift exactly and
// have no Alt. A plain-key row with shift needs Shift down and no Alt. A letter row ignores Caps Lock: a lowercase key
// needs Shift up, an uppercase key needs Shift down, so y and Shift+Y can be two rows. Any other plain key matches
// KeyboardEvent.key as typed. No plain key runs with Ctrl or Cmd held.
const matches = (row, e) => {
  if (!row.key || !!row.mod !== (e.ctrlKey || e.metaKey)) return false;
  const isKey = row.key instanceof RegExp ? row.key.test(e.key) : row.key === e.key;
  if (row.mod) return !e.altKey && !!row.shift === e.shiftKey && e.key.toLowerCase() === row.key;
  if (row.shift) return e.shiftKey && !e.altKey && isKey;
  if (typeof row.key === 'string' && /^[a-z]$/i.test(row.key)) {
    return e.key.toLowerCase() === row.key.toLowerCase() && e.shiftKey === (row.key !== row.key.toLowerCase());
  }
  return isKey;
};

/**
 * The shortcut table and the lookups on it.
 *
 * @returns {{
 *   visibleGroups: (
 *     canWrite: boolean,
 *     isUsingSprints?: boolean,
 *   ) => Array<{ scope: string, title: string, rows: object[] }>,
 *   findRow: (scope: string, e: KeyboardEvent) => object | undefined,
 *   startsSequence: (e: KeyboardEvent) => boolean,
 *   findSequence: (e: KeyboardEvent) => object | undefined,
 *   isTyping: (el: Element | null) => boolean,
 * }} The groups a viewer sees (rows for sprints go while isUsingSprints is false, default true, and a group with
 *   no rows for them is left out), the row a key event runs, whether a key
 *   event is the first key of a sequence, the sequence row a second key completes, and whether an element takes typed
 *   text.
 */
export const useShortcutTable = () => {
  const visibleGroups = (canWrite, isUsingSprints = true) =>
    GROUPS.filter((g) => isUsingSprints || !g.sprint)
      .map((g) => ({
        ...g,
        rows: g.rows
          .filter((r) => (canWrite || !r.write) && (isUsingSprints || !r.sprint))
          .map((r) => (!isUsingSprints && r.offLabel ? { ...r, label: r.offLabel } : r)),
      }))
      .filter((g) => g.rows.length);
  const findRow = (scope, e) => GROUPS.find((g) => g.scope === scope)?.rows.find((r) => matches(r, e));
  const sequences = GROUPS.find((g) => g.scope === 'go').rows;
  const startsSequence = (e) => sequences.some((r) => matches({ key: r.sequence[0] }, e));
  const findSequence = (e) => sequences.find((r) => matches({ key: r.sequence[1] }, e));
  const isTyping = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  return { visibleGroups, findRow, startsSequence, findSequence, isTyping };
};
