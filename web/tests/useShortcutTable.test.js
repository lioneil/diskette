import { describe, expect, it } from 'vitest';
import { useShortcutTable } from '@/composables/useShortcutTable.js';

const { visibleGroups, findRow, findSequence, startsSequence, isTyping } = useShortcutTable();

// A key event as a document listener receives it.
const key = (name, mods = {}) => ({
  key: name,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});

describe('the shortcut table', () => {
  it('finds the board row a chord runs', () => {
    expect(findRow('board', key('p', { ctrlKey: true }))?.action).toBe('search');
    expect(findRow('board', key('P', { metaKey: true, shiftKey: true }))?.action).toBe('command');
    expect(findRow('board', key(',', { ctrlKey: true }))?.action).toBe('settings');
  });

  it('matches a plain key as typed, and never with Ctrl or Cmd held', () => {
    expect(findRow('board', key('c'))?.action).toBe('newTicket');
    expect(findRow('board', key('C', { shiftKey: true }))).toBeUndefined();
    expect(findRow('board', key('c', { ctrlKey: true }))).toBeUndefined();
    expect(findRow('board', key('?', { shiftKey: true }))?.action).toBe('shortcuts');
    expect(findRow('board', key('['))?.action).toBe('sidebar');
  });

  it('ignores Caps Lock for a letter row and still tells y from Shift+Y', () => {
    expect(findRow('board', key('C'))?.action).toBe('newTicket');
    expect(findRow('board', key('C', { shiftKey: true }))).toBeUndefined();
    expect(findRow('drawer', key('Y'))?.action).toBe('copyLink');
    expect(findRow('drawer', key('Y', { shiftKey: true }))?.action).toBe('copyPath');
    expect(findRow('drawer', key('y', { shiftKey: true }))?.action).toBe('copyPath');
  });

  it('leaves the rows without an action to their own listeners', () => {
    expect(findRow('board', key('/'))).toBeUndefined();
    expect(findRow('board', key('Escape'))).toBeUndefined();
  });

  it('lists the board rows in the order the modal shows them', () => {
    expect(visibleGroups(true)[0].title).toBe('On the board');
    expect(visibleGroups(true)[0].rows.map((r) => r.label)).toEqual([
      'Search tickets',
      'Run a command',
      'Open settings',
      'Filter the board, the Planning page or the Tickets page',
      'Clear the filter on the board, the Planning page or the Tickets page',
      'New ticket',
      'Move between cards',
      'Move the focused card',
      "Open the focused card's or lane's menu",
      'Open the focused ticket',
      'Close the ticket or a dialog',
      'Toggle the sidebar',
      'Show this list',
    ]);
  });

  it('words the filter rows without the Planning page while sprints are off', () => {
    const labels = visibleGroups(true, false)[0].rows.map((r) => r.label);
    expect(labels).toContain('Filter the board or the Tickets page');
    expect(labels).toContain('Clear the filter on the board or the Tickets page');
    expect(labels.join('|')).not.toContain('Planning');
    expect(visibleGroups(true, true)[0].rows.map((r) => r.label)).toContain(
      'Filter the board, the Planning page or the Tickets page',
    );
  });

  it('leaves the write rows out for a viewer without write access', () => {
    const labels = visibleGroups(false)[0].rows.map((r) => r.label);
    expect(labels).not.toContain('New ticket');
    expect(labels).not.toContain('Move the focused card');
    expect(labels).toHaveLength(11);
  });

  it('has no key on the menu row, so no handler of the table runs it', () => {
    const row = visibleGroups(true)[0].rows.find((r) => r.label === "Open the focused card's or lane's menu");
    expect(row.keys).toEqual(['Menu', 'or', 'Shift', 'F10']);
    expect(row).not.toHaveProperty('key');
    expect(row).not.toHaveProperty('action');
    expect(row).not.toHaveProperty('write');
  });

  it('knows an element that takes typing', () => {
    expect(isTyping({ tagName: 'INPUT' })).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isTyping({ tagName: 'BUTTON', isContentEditable: false })).toBe(false);
    expect(isTyping(null)).toBe(false);
  });

  it('finds the drawer row a key runs', () => {
    expect(findRow('drawer', key('j'))?.action).toBe('next');
    expect(findRow('drawer', key('5'))?.action).toBe('document');
    expect(findRow('drawer', key('0'))).toBeUndefined();
    expect(findRow('drawer', key('y'))?.action).toBe('copyLink');
    expect(findRow('drawer', key('Y', { shiftKey: true }))?.action).toBe('copyPath');
    expect(findRow('drawer', key('p', { ctrlKey: true }))).toBeUndefined();
  });

  it('finds Shift+C as New ticket in this epic in the drawer and plain c as none', () => {
    expect(findRow('drawer', key('C', { shiftKey: true }))?.action).toBe('newTicketInEpic');
    expect(findRow('drawer', key('c'))).toBeUndefined();
    expect(findRow('board', key('c'))?.action).toBe('newTicket');
  });

  it('finds T as Change the type in the drawer, and no row for Shift+T', () => {
    expect(findRow('drawer', key('t'))?.action).toBe('type');
    expect(findRow('drawer', key('T', { shiftKey: true }))).toBeUndefined();
  });

  it('lists the row for a writer only', () => {
    expect(visibleGroups(true)[5].rows.map((r) => r.label)).toContain('New ticket in this epic');
    expect(visibleGroups(false)[3].rows.map((r) => r.label)).not.toContain('New ticket in this epic');
  });

  it('leaves out the sprint rows while sprints are off', () => {
    const groups = visibleGroups(true, false);
    expect(groups.map((g) => g.title)).toEqual([
      'On the board',
      'Go to',
      'On a wiki page',
      'Selection',
      'In the ticket drawer',
      'While writing',
    ]);
    expect(groups[1].rows.map((r) => r.label)).toEqual(['Open Tickets', 'Open the board', 'Open the wiki']);
    expect(groups[4].rows.map((r) => r.label)).not.toContain('Change the sprint');
  });

  it('keeps every row with sprints on or no second argument', () => {
    for (const groups of [visibleGroups(true), visibleGroups(true, true)]) {
      expect(groups.map((g) => g.title)).toEqual([
        'On the board',
        'Go to',
        'On the Planning page',
        'On a wiki page',
        'Selection',
        'In the ticket drawer',
        'While writing',
      ]);
      expect(groups[5].rows).toHaveLength(17);
    }
  });

  it('drops write rows and sprint rows together', () => {
    const groups = visibleGroups(false, false);
    expect(groups.flatMap((g) => g.rows.map((r) => r.label))).not.toContain('Change the sprint');
    expect(groups.map((g) => g.title)).not.toContain('On the Planning page');
  });

  it('lists the groups in the order the modal shows them', () => {
    expect(visibleGroups(true).map((g) => g.title)).toEqual([
      'On the board',
      'Go to',
      'On the Planning page',
      'On a wiki page',
      'Selection',
      'In the ticket drawer',
      'While writing',
    ]);
  });

  it('lists the drawer group, and leaves its write rows out for a viewer without write access', () => {
    expect(visibleGroups(true)[5].rows).toHaveLength(17);
    expect(visibleGroups(true)[5].rows.map((r) => r.label)).toContain('Change the type');
    const labels = visibleGroups(false)[3].rows.map((r) => r.label);
    expect(labels).not.toContain('Change the type');
    expect(labels).not.toContain('Edit the description');
    expect(labels).not.toContain('Move to another column');
    expect(labels).toContain('Read the spec');
    expect(labels).not.toContain('New ticket in this epic');
    expect(labels).toHaveLength(8);
  });
});

describe('the Go to and Planning page groups', () => {
  it('starts a sequence only with a plain g', () => {
    expect(startsSequence(key('g'))).toBe(true);
    expect(startsSequence(key('G', { shiftKey: true }))).toBe(false);
    expect(startsSequence(key('g', { ctrlKey: true }))).toBe(false);
    expect(startsSequence(key('p'))).toBe(false);
  });

  it('finds the row a second key completes, and none for the old S and L', () => {
    expect(findSequence(key('p'))?.action).toBe('planning');
    expect(findSequence(key('b'))?.action).toBe('board');
    expect(findSequence(key('s'))).toBeUndefined();
    expect(findSequence(key('l'))).toBeUndefined();
  });

  it('lists G then T as Open Tickets', () => {
    expect(findSequence(key('t'))).toMatchObject({ action: 'tickets', label: 'Open Tickets' });
  });

  it('lists the sequences with their keys, and N for a viewer who can write', () => {
    expect(visibleGroups(true)[1].rows.map((r) => r.keys)).toEqual([
      ['G', 'then', 'P'],
      ['G', 'then', 'T'],
      ['G', 'then', 'B'],
      ['G', 'then', 'W'],
    ]);
    expect(findRow('planning', key('n'))?.action).toBe('planSprint');
    expect(visibleGroups(true)[2].rows.map((r) => r.keys)).toEqual([
      ['N'],
      ['Shift', 'N'],
      ['Shift', 'F'],
      ['Alt', '↑', '↓'],
      ['Esc'],
    ]);
  });

  it('finds Shift+N as New epic and N as Plan a sprint', () => {
    expect(findRow('planning', key('N', { shiftKey: true }))?.action).toBe('newEpic');
    expect(findRow('planning', key('n'))?.action).toBe('planSprint');
  });

  it('lists New epic after Plan a sprint, for a writer only', () => {
    expect(
      visibleGroups(true)[2]
        .rows.slice(0, 2)
        .map((r) => r.label),
    ).toEqual(['Plan a sprint', 'New epic']);
    expect(
      visibleGroups(false)
        .find((g) => g.scope === 'planning')
        .rows.map((r) => r.label),
    ).toEqual(['Search the epics']);
  });

  it('finds Shift+F as Search the epics on the Planning page, for a viewer too, and no row for plain f or Shift+F10', () => {
    expect(findRow('planning', key('F', { shiftKey: true }))).toMatchObject({
      label: 'Search the epics',
      action: 'searchEpics',
    });
    expect(findRow('planning', key('F', { shiftKey: true }))?.write).toBeUndefined();
    expect(findRow('planning', key('f'))).toBeUndefined();
    expect(findRow('planning', key('F10', { shiftKey: true }))).toBeUndefined();
  });

  it('lists the Alt move row with no key of its own, so no handler of the table runs it', () => {
    const row = visibleGroups(true)[2].rows[3];
    expect(row.label).toBe('Move the focused ticket within its group');
    expect(row.action).toBeUndefined();
    expect(findRow('planning', key('ArrowUp', { altKey: true }))).toBeUndefined();
  });

  it('finds the selection row a key runs', () => {
    expect(findRow('selection', key('x'))?.action).toBe('toggle');
    expect(findRow('selection', key('X', { shiftKey: true }))).toBeUndefined();
    expect(findRow('selection', key('ArrowDown', { shiftKey: true }))?.action).toBe('extend');
    expect(findRow('selection', key('ArrowUp', { shiftKey: true }))?.action).toBe('extend');
    expect(findRow('selection', key('ArrowDown'))).toBeUndefined();
    expect(findRow('selection', key('ArrowDown', { shiftKey: true, altKey: true }))).toBeUndefined();
    expect(findRow('selection', key('ArrowDown', { shiftKey: true, ctrlKey: true }))).toBeUndefined();
    expect(findRow('selection', key('a', { ctrlKey: true }))?.action).toBe('group');
    expect(findRow('selection', key('a', { metaKey: true }))?.action).toBe('group');
    expect(findRow('selection', key('a'))).toBeUndefined();
    expect(findRow('selection', key('Escape'))).toBeUndefined();
  });

  it('lists the Selection group for a writer with sprints on or off, and for no one else', () => {
    const group = visibleGroups(true).find((g) => g.title === 'Selection');
    expect(group.rows.map((r) => r.label)).toEqual([
      'Toggle the focused ticket',
      'Extend the selection',
      "Select the lane's or the group's tickets",
      'Clear the selection',
    ]);
    expect(group.rows.map((r) => r.keys)).toEqual([['X'], ['Shift', '↑', '↓'], ['Mod', 'A'], ['Esc']]);
    expect(visibleGroups(false).map((g) => g.title)).not.toContain('Selection');
    const offGroup = visibleGroups(true, false).find((g) => g.title === 'Selection');
    expect(offGroup.rows.map((r) => r.label)).toEqual([
      'Toggle the focused ticket',
      'Extend the selection',
      "Select the lane's tickets",
      'Clear the selection',
    ]);
    expect(visibleGroups(false, false).map((g) => g.title)).not.toContain('Selection');
  });

  it('leaves only the search row of the Planning page group for a viewer without write access', () => {
    expect(visibleGroups(false).map((g) => g.title)).toEqual([
      'On the board',
      'Go to',
      'On the Planning page',
      'In the ticket drawer',
    ]);
  });
});
