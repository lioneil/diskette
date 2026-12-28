import { describe, expect, it } from 'vitest';
import { useTicketHistoryEntry } from '@/composables/useTicketHistoryEntry.js';

const entry = (action, fields, rest = { by: 'ada', via: 'web' }) => ({
  at: '2026-12-28T09:00:00.000+08:00',
  action,
  changes: fields.map((field) => ({ field, from: 'a', to: 'b' })),
  ...rest,
});

const words = (e) => {
  const { name, action, via } = useTicketHistoryEntry(e);
  return [name.value, action.value, via.value];
};

describe('the words of a history entry', () => {
  it.each([
    [entry('create', []), 'created the ticket'],
    [entry('move', ['column']), 'moved the ticket'],
    [entry('document', []), 'added a document'],
    [entry('renumber', ['code']), 'gave the ticket a new code'],
    [entry('edit', ['due']), 'changed the due date'],
    [entry('edit', ['parent']), 'changed the epic'],
    [entry('edit', ['relates']), 'changed the links'],
    [entry('edit', ['body']), 'edited the description'],
    [entry('edit', ['blocks', 'relates']), 'changed 2 fields'],
  ])('says what %o did', (e, expected) => {
    expect(words(e)).toEqual(['ada', expected, 'Board']);
  });

  it('takes a change with no author and no way in for a hand edit, whatever it changed', () => {
    expect(words(entry('move', ['column'], {}))).toEqual(['Unknown author', 'edited the file by hand', '']);
  });

  it('does not call a change hand made when only its author is unknown, or a ticket created by hand edited', () => {
    expect(words(entry('edit', ['title'], { via: 'cli' }))).toEqual(['Unknown author', 'changed the title', 'CLI']);
    expect(words(entry('create', [], {}))).toEqual(['Unknown author', 'created the ticket', '']);
  });

  it('names the changed sections and the kind of a new document', () => {
    const body = { ...entry('edit', []), changes: [{ field: 'body', sections: ['', 'Goal'] }] };
    expect(useTicketHistoryEntry(body).lines.value).toEqual([
      { field: 'body', label: 'Description', text: 'Text before the first heading, Goal' },
    ]);
    expect(useTicketHistoryEntry({ ...entry('document', []), document: 'spec' }).lines.value).toEqual([
      { field: 'document', label: 'Document', text: 'Spec' },
    ]);
  });
});
