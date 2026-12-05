// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFERENCES } from '@/preferences.js';

async function loadWith(saved) {
  localStorage.setItem(PREFERENCES.boardView, JSON.stringify(saved));
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  return { ...useBoardView(), meta: useMeta().meta };
}

describe('restoring saved board filters', () => {
  beforeEach(() => localStorage.clear());

  it('maps the old priority names to their new names', async () => {
    const { filters } = await loadWith({ filters: { priority: ['Highest', 'High', 'Lowest'] } });
    expect(filters.priority).toEqual(['Critical', 'High', 'Trivial']);
  });

  it('ignores a saved sprint filter', async () => {
    const { filters } = await loadWith({ filters: { type: ['bug'], sprint: ['SPRINT-0001'] } });
    expect(filters.sprint).toBeUndefined();
    expect(filters.type).toEqual(['bug']);
  });

  it('keeps [] for an epic list that holds a non-string and still reads the others', async () => {
    const { filters } = await loadWith({ filters: { epic: ['E-1', 2], type: ['bug'] } });
    expect(filters.epic).toEqual([]);
    expect(filters.type).toEqual(['bug']);
  });
});

describe('restoring a saved epic filter', () => {
  beforeEach(() => localStorage.clear());

  it('restores a saved epic filter', async () => {
    const { filters } = await loadWith({ filters: { epic: ['E-1'] } });
    expect(filters.epic).toEqual(['E-1']);
  });

  it('keeps [] for an epic filter it cannot read and still reads the others', async () => {
    const { filters } = await loadWith({ filters: { epic: 'E-1', type: ['bug'] } });
    expect(filters.epic).toEqual([]);
    expect(filters.type).toEqual(['bug']);
  });

  it('keeps [] for an epic list that holds a non-string and still reads the others', async () => {
    const { filters } = await loadWith({ filters: { epic: ['E-1', 2], type: ['bug'] } });
    expect(filters.epic).toEqual([]);
    expect(filters.type).toEqual(['bug']);
  });
});
