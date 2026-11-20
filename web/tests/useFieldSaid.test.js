import { describe, expect, it } from 'vitest';
import { useFieldSaid } from '@/composables/useFieldSaid.js';

const { said } = useFieldSaid();

describe('the saved-field texts', () => {
  it('says the type with the article for its key', () => {
    expect(said('type', 'ABC-0001', 'epic')).toBe('ABC-0001 is now an epic');
    expect(said('type', 'ABC-0001', 'bug')).toBe('ABC-0001 is now a bug');
  });

  it('says the priority', () => {
    expect(said('priority', 'ABC-0001', 'High')).toBe('ABC-0001 priority set to High');
  });

  it('says the assignee, and the empty key as unassigned', () => {
    expect(said('assignee', 'ABC-0001', 'ana')).toBe('ABC-0001 assigned to ana');
    expect(said('assignee', 'ABC-0001', '')).toBe('ABC-0001 unassigned');
  });

  it('says the sprint, and the empty key as taken out of its sprint', () => {
    expect(said('sprint', 'ABC-0001', 'SPRINT-0001')).toBe('ABC-0001 added to SPRINT-0001');
    expect(said('sprint', 'ABC-0001', '')).toBe('ABC-0001 taken out of its sprint');
  });

  it('says the parent, and the empty key as no parent', () => {
    expect(said('parent', 'ABC-0001', 'ABC-0009')).toBe('ABC-0001 parent set to ABC-0009');
    expect(said('parent', 'ABC-0001', '')).toBe('ABC-0001 has no parent');
  });
});
