// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFERENCES } from '@/preferences.js';

async function loadWith(saved) {
  localStorage.setItem(PREFERENCES.boardView, JSON.stringify(saved));
  vi.resetModules();
  const { useBoardView } = await import('@/composables/useBoardView.js');
  return useBoardView();
}

describe('restoring saved board filters', () => {
  beforeEach(() => localStorage.clear());

  it('maps the old priority names to their new names', async () => {
    const { filters } = await loadWith({ filters: { priority: ['Highest', 'High', 'Lowest'] } });
    expect(filters.priority).toEqual(['Critical', 'High', 'Trivial']);
  });
});
