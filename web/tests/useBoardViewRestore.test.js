// @vitest-environment happy-dom
import { nextTick } from 'vue';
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

  const SAVED = { filters: { type: ['bug'], sprint: ['SPRINT-0001'] } };
  const stored = () => JSON.parse(localStorage.getItem(PREFERENCES.boardView));

  it('clears a restored sprint filter once the meta says sprints are off', async () => {
    const { filters, meta } = await loadWith(SAVED);
    expect(filters.sprint).toEqual(['SPRINT-0001']);
    meta.value = { sprints: false };
    await nextTick();
    expect(filters.sprint).toEqual([]);
    expect(filters.type).toEqual(['bug']);
    expect(stored().filters.sprint).toEqual([]);
  });

  it('clears a restored sprint filter at once when the meta already reads off', async () => {
    localStorage.setItem(PREFERENCES.boardView, JSON.stringify(SAVED));
    vi.resetModules();
    const { useMeta } = await import('@/composables/useMeta.js');
    useMeta().meta.value = { sprints: false };
    const { useBoardView } = await import('@/composables/useBoardView.js');
    const { filters } = useBoardView();
    expect(filters.sprint).toEqual([]);
    expect(filters.type).toEqual(['bug']);
  });

  it('clears a sprint filter set while sprints are off', async () => {
    const { filters, meta } = await loadWith({});
    meta.value = { sprints: false };
    await nextTick();
    filters.sprint = ['SPRINT-0002'];
    await nextTick();
    expect(filters.sprint).toEqual([]);
  });

  it('keeps the filter while the meta has not loaded or sprints are on', async () => {
    const { filters, meta } = await loadWith(SAVED);
    await nextTick();
    expect(filters.sprint).toEqual(['SPRINT-0001']);
    meta.value = { sprints: true };
    await nextTick();
    expect(filters.sprint).toEqual(['SPRINT-0001']);
  });

  it('leaves the cleared filter cleared when sprints are turned on again', async () => {
    const { filters, meta } = await loadWith(SAVED);
    meta.value = { sprints: false };
    await nextTick();
    meta.value.sprints = true;
    await nextTick();
    expect(filters.sprint).toEqual([]);
  });
});
