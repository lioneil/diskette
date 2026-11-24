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
});
