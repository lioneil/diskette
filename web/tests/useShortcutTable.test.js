import { describe, expect, it } from 'vitest';
import { useShortcutTable } from '@/composables/useShortcutTable.js';

const { visibleGroups, findRow, isTyping } = useShortcutTable();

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
      'Filter the board',
      'Clear the board filter',
      'New ticket',
      'Move between cards',
      'Move the focused card',
      'Open the focused ticket',
      'Close the ticket or a dialog',
      'Toggle the sidebar',
      'Show this list',
    ]);
  });

  it('leaves the write rows out for a viewer without write access', () => {
    const labels = visibleGroups(false)[0].rows.map((r) => r.label);
    expect(labels).not.toContain('New ticket');
    expect(labels).not.toContain('Move the focused card');
    expect(labels).toHaveLength(10);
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

  it('lists the drawer group, and leaves its write rows out for a viewer without write access', () => {
    expect(visibleGroups(true).map((g) => g.title)).toEqual(['On the board', 'In the ticket drawer']);
    expect(visibleGroups(true)[1].rows).toHaveLength(13);
    const labels = visibleGroups(false)[1].rows.map((r) => r.label);
    expect(labels).not.toContain('Edit the description');
    expect(labels).not.toContain('Move to another column');
    expect(labels).toContain('Read the spec');
    expect(labels).toHaveLength(8);
  });
});
