// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.drawer.collapsed';
const SECTIONS = ['links', 'tickets', 'documents', 'comments'];

// A fresh copy of the modules each time, since the choices are created when they load.
async function load(dir = '/work/a') {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir, columns: [] };
  await nextTick();
  return (await import('@/composables/useDrawerCollapse.js')).useDrawerCollapse();
}

const saved = () => JSON.parse(localStorage.getItem(KEY));

describe('the collapsed drawer sections', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('start every section expanded', async () => {
    const { isCollapsed } = await load();
    for (const section of SECTIONS) expect(isCollapsed(section)).toBe(false);
    expect(isCollapsed('stars')).toBe(false);
  });

  it('flip with a toggle and are saved for the folder', async () => {
    const { isCollapsed, toggle } = await load();
    toggle('links');
    toggle('comments');
    await nextTick();
    expect(isCollapsed('links')).toBe(true);
    expect(saved()).toEqual({ '/work/a': { links: true, comments: true } });
    toggle('links');
    await nextTick();
    expect(isCollapsed('links')).toBe(false);
    expect(saved()['/work/a'].links).toBe(false);
  });

  it('expand opens a collapsed section and writes nothing for an expanded one', async () => {
    const { isCollapsed, toggle, expand } = await load();
    toggle('tickets');
    await nextTick();
    const write = vi.spyOn(localStorage, 'setItem');
    expand('tickets');
    await nextTick();
    expect(isCollapsed('tickets')).toBe(false);
    expect(write).toHaveBeenCalledTimes(1);
    write.mockClear();
    expand('tickets');
    await nextTick();
    expect(write).not.toHaveBeenCalled();
  });

  it('come back for the same folder and not for another', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { tickets: true }, '/work/b': { links: true } }));
    const same = await load('/work/a');
    expect(same.isCollapsed('tickets')).toBe(true);
    expect(same.isCollapsed('links')).toBe(false);
  });

  it('keep the choice for another ticket', async () => {
    const first = await load();
    first.toggle('links');
    const { useDrawerCollapse } = await import('@/composables/useDrawerCollapse.js');
    expect(useDrawerCollapse().isCollapsed('links')).toBe(true);
  });

  it.each(['{not json', '[]', '"x"', 'null'])(
    'leave every section expanded when the saved value is %s',
    async (raw) => {
      localStorage.setItem(KEY, raw);
      const { isCollapsed } = await load();
      for (const section of SECTIONS) expect(isCollapsed(section)).toBe(false);
    },
  );

  it('leave the sections expanded when the folder entry is not an object', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': ['links'] }));
    const { isCollapsed } = await load();
    expect(isCollapsed('links')).toBe(false);
  });

  it('drop a section the drawer does not have and a value that is not a boolean', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { links: 'yes', stars: true, comments: true } }));
    const { isCollapsed, toggle } = await load();
    expect(isCollapsed('links')).toBe(false);
    expect(isCollapsed('stars')).toBe(false);
    expect(isCollapsed('comments')).toBe(true);
    toggle('tickets');
    await nextTick();
    expect(saved()['/work/a']).toEqual({ comments: true, tickets: true });
  });

  it('keeps another folder entry when it saves', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/b': { links: true } }));
    const { toggle } = await load('/work/a');
    toggle('comments');
    await nextTick();
    expect(saved()).toEqual({ '/work/a': { comments: true }, '/work/b': { links: true } });
  });

  it('still collapses when the storage refuses the write', async () => {
    const { isCollapsed, toggle } = await load();
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    toggle('links');
    await nextTick();
    expect(isCollapsed('links')).toBe(true);
  });
});
