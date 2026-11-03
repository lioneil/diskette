// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const COLLAPSED = 'diskette.planning.collapsed';
const CLOSED = 'diskette.planning.closed';
const active = { code: 'SPRINT-0002', state: 'active' };
const closed = { code: 'SPRINT-0001', state: 'closed' };
const backlog = { code: 'backlog', state: 'backlog' };

// A fresh copy of the modules each time, since the choices are created when they load.
async function load(dir = '/work/a') {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  useMeta().meta.value = { dir, columns: [] };
  useSprints().sprints.value = [active, closed];
  useSprints().isLoaded.value = true;
  await nextTick();
  return (await import('@/composables/usePlanningCollapse.js')).usePlanningCollapse();
}

const saved = () => JSON.parse(localStorage.getItem(COLLAPSED));

describe('the collapsed Planning groups', () => {
  beforeEach(() => localStorage.clear());

  it('start expanded, except a closed sprint', async () => {
    const { isCollapsed } = await load();
    expect(isCollapsed(active)).toBe(false);
    expect(isCollapsed(backlog)).toBe(false);
    expect(isCollapsed(closed)).toBe(true);
  });

  it('flip with a toggle and are saved for the folder', async () => {
    const { isCollapsed, toggle } = await load();
    toggle(active);
    toggle(closed);
    await nextTick();
    expect(isCollapsed(active)).toBe(true);
    expect(isCollapsed(closed)).toBe(false);
    expect(saved()['/work/a']).toEqual({ 'SPRINT-0002': true, 'SPRINT-0001': false });
  });

  it('come back for the same folder and not for another', async () => {
    localStorage.setItem(
      COLLAPSED,
      JSON.stringify({ '/work/a': { backlog: true }, '/work/b': { 'SPRINT-0002': true } }),
    );
    const same = await load('/work/a');
    expect(same.isCollapsed(backlog)).toBe(true);
    expect(same.isCollapsed(active)).toBe(false);
  });

  it('drop a sprint that no longer exists', async () => {
    localStorage.setItem(COLLAPSED, JSON.stringify({ '/work/a': { 'SPRINT-0009': true, 'SPRINT-0002': true } }));
    await load('/work/a');
    expect(saved()['/work/a']).toEqual({ 'SPRINT-0002': true });
  });

  it('leave every group at its default when the saved value is malformed', async () => {
    localStorage.setItem(COLLAPSED, '{not json');
    const { isCollapsed } = await load();
    expect(isCollapsed(active)).toBe(false);
    expect(isCollapsed(closed)).toBe(true);
  });
});

describe('the Closed sprints toggle', () => {
  beforeEach(() => localStorage.clear());

  it('starts closed, opens with a toggle and is remembered', async () => {
    const first = await load();
    expect(first.closedOpen.value).toBe(false);
    first.toggleClosed();
    await nextTick();
    expect(localStorage.getItem(CLOSED)).toBe('true');
    const again = await load();
    expect(again.closedOpen.value).toBe(true);
  });
});
