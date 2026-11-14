// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

/** @type {import('vue').App[]} */
let apps = [];

/**
 * Mounts a component that calls a composable in its setup.
 *
 * @template T
 * @param {() => T} use - The composable to call.
 * @param {boolean} [withRouter] - Whether to install a router, for a composable that reads one.
 * @returns {{ result: T, app: import('vue').App }} What the composable returned and the mounted app.
 */
function consumer(use, withRouter = false) {
  let result;
  const app = createApp({
    setup() {
      result = use();
      return () => h('div');
    },
  });
  if (withRouter)
    app.use(
      createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] }),
    );
  app.mount(document.createElement('div'));
  apps.push(app);
  return { result, app };
}

/**
 * Counts the writes of one storage key.
 *
 * @param {import('vitest').MockInstance} spy - The spy on `setItem`.
 * @param {string} key - The storage key.
 * @returns {number} How many times the key was written.
 */
const writes = (spy, key) => spy.mock.calls.filter(([k]) => k === key).length;

/** @type {import('vitest').MockInstance} */
let setItem;

// One spy for the whole file: a spy made again on Storage.prototype after a restore records nothing in happy-dom.
beforeAll(() => {
  setItem = vi.spyOn(Storage.prototype, 'setItem');
});

beforeEach(() => {
  localStorage.clear();
  setItem.mockClear();
});

afterEach(() => {
  for (const app of apps) app.unmount();
  apps = [];
});

afterAll(() => {
  setItem.mockRestore();
});

describe('useDoneWindow watcher', () => {
  const KEY = 'diskette.board.done';
  const load = () => {
    vi.resetModules();
    return import('@/composables/useDoneWindow.js');
  };

  it('saves the setting after the first call', async () => {
    const { useDoneWindow } = await load();
    const { setting } = consumer(useDoneWindow).result;
    setting.value = 'days';
    await nextTick();
    expect(writes(setItem, KEY)).toBe(1);
  });

  it('writes the setting once with two consumers', async () => {
    const { useDoneWindow } = await load();
    const { setting } = consumer(useDoneWindow).result;
    consumer(useDoneWindow);
    setting.value = 'days';
    await nextTick();
    expect(writes(setItem, KEY)).toBe(1);
  });

  it('keeps saving after the first consumer unmounts', async () => {
    const { useDoneWindow } = await load();
    const a = consumer(useDoneWindow);
    consumer(useDoneWindow);
    a.app.unmount();
    a.result.setting.value = 'days';
    await nextTick();
    expect(writes(setItem, KEY)).toBe(1);
  });
});

describe('usePlanningCollapse watchers', () => {
  const COLLAPSED = 'diskette.planning.collapsed';
  const CLOSED = 'diskette.planning.closed';
  const load = async () => {
    const { usePlanningCollapse } = (vi.resetModules(), await import('@/composables/usePlanningCollapse.js'));
    const { useMeta } = await import('@/composables/useMeta.js');
    const { useSprints } = await import('@/composables/useSprints.js');
    return { usePlanningCollapse, meta: useMeta().meta, isLoaded: useSprints().isLoaded };
  };
  const ready = async ({ meta, isLoaded }) => {
    meta.value = { dir: '/work/a' };
    isLoaded.value = true;
    await nextTick();
    setItem.mockClear();
  };

  it('saves the closed toggle after the first call', async () => {
    const { usePlanningCollapse } = await load();
    const { closedOpen } = consumer(usePlanningCollapse).result;
    closedOpen.value = true;
    await nextTick();
    expect(writes(setItem, CLOSED)).toBe(1);
  });

  it('writes the closed toggle once with two consumers', async () => {
    const { usePlanningCollapse } = await load();
    const { closedOpen } = consumer(usePlanningCollapse).result;
    consumer(usePlanningCollapse);
    closedOpen.value = true;
    await nextTick();
    expect(writes(setItem, CLOSED)).toBe(1);
  });

  it('writes the choices once with two consumers', async () => {
    const mod = await load();
    const { toggle } = consumer(mod.usePlanningCollapse).result;
    consumer(mod.usePlanningCollapse);
    await ready(mod);
    toggle({ code: 'backlog', state: 'open' });
    await nextTick();
    expect(writes(setItem, COLLAPSED)).toBe(1);
  });

  it('keeps saving after the first consumer unmounts', async () => {
    const mod = await load();
    const a = consumer(mod.usePlanningCollapse);
    const b = consumer(mod.usePlanningCollapse);
    await ready(mod);
    a.app.unmount();
    b.result.toggle({ code: 'backlog', state: 'open' });
    b.result.closedOpen.value = true;
    await nextTick();
    expect(writes(setItem, COLLAPSED)).toBe(1);
    expect(writes(setItem, CLOSED)).toBe(1);
  });
});

describe('useBoardView watchers', () => {
  const VIEW = 'diskette.board.view';
  const LANES = 'diskette.board.lanes';
  const load = async () => {
    const { useBoardView } = (vi.resetModules(), await import('@/composables/useBoardView.js'));
    const { useMeta } = await import('@/composables/useMeta.js');
    return { useBoardView, meta: useMeta().meta };
  };
  const ready = async ({ meta }) => {
    meta.value = { dir: '/work/a', columns: ['todo', 'done'].map((name) => ({ name })) };
    await nextTick();
    setItem.mockClear();
  };

  it('saves the view after the first call', async () => {
    const { useBoardView } = await load();
    const { filters } = consumer(useBoardView).result;
    filters.priority = ['High'];
    await nextTick();
    expect(writes(setItem, VIEW)).toBe(1);
  });

  it('writes the view once with two consumers', async () => {
    const { useBoardView } = await load();
    const { filters } = consumer(useBoardView).result;
    consumer(useBoardView);
    filters.priority = ['High'];
    await nextTick();
    expect(writes(setItem, VIEW)).toBe(1);
  });

  it('writes the lanes once with two consumers', async () => {
    const mod = await load();
    const { toggleColumn } = consumer(mod.useBoardView).result;
    consumer(mod.useBoardView);
    await ready(mod);
    toggleColumn('todo');
    await nextTick();
    expect(writes(setItem, LANES)).toBe(1);
  });

  it('keeps saving after the first consumer unmounts', async () => {
    const mod = await load();
    const a = consumer(mod.useBoardView);
    const b = consumer(mod.useBoardView);
    await ready(mod);
    a.app.unmount();
    b.result.filters.priority = ['High'];
    b.result.toggleColumn('todo');
    await nextTick();
    expect(writes(setItem, VIEW)).toBe(1);
    expect(writes(setItem, LANES)).toBe(1);
  });
});

describe('useNewTicketModal watchers', () => {
  const load = () => {
    vi.resetModules();
    return import('@/composables/useNewTicketModal.js');
  };

  it('clears the title error when the title changes, with two consumers', async () => {
    const { useNewTicketModal } = await load();
    const { error, form } = consumer(useNewTicketModal, true).result;
    consumer(useNewTicketModal, true);
    error.value = 'x';
    form.value.title = 'A title';
    await nextTick();
    expect(error.value).toBe('');
  });

  it('keeps clearing the title error after the first consumer unmounts', async () => {
    const { useNewTicketModal } = await load();
    const a = consumer(useNewTicketModal, true);
    consumer(useNewTicketModal, true);
    a.app.unmount();
    a.result.error.value = 'x';
    a.result.form.value.title = 'A title';
    await nextTick();
    expect(a.result.error.value).toBe('');
  });

  it('clears the points error when the points change', async () => {
    const { useNewTicketModal } = await load();
    const { pointsError, form } = consumer(useNewTicketModal, true).result;
    pointsError.value = 'x';
    form.value.points = '3';
    await nextTick();
    expect(pointsError.value).toBe('');
  });
});

describe('useAddDocumentModal watcher', () => {
  const load = () => {
    vi.resetModules();
    return import('@/composables/useAddDocumentModal.js');
  };

  it('clears the error when the kind changes', async () => {
    const { useAddDocumentModal } = await load();
    const { error, newKind } = consumer(useAddDocumentModal, true).result;
    consumer(useAddDocumentModal, true);
    error.value = 'x';
    newKind.value = 'design';
    await nextTick();
    expect(error.value).toBe('');
  });

  it('keeps clearing the error after the first consumer unmounts', async () => {
    const { useAddDocumentModal } = await load();
    const a = consumer(useAddDocumentModal, true);
    consumer(useAddDocumentModal, true);
    a.app.unmount();
    a.result.error.value = 'x';
    a.result.newKind.value = 'design';
    await nextTick();
    expect(a.result.error.value).toBe('');
  });
});

describe('shared watcher scope', () => {
  // Each row is a module and the shared composables it calls that make a detached scope of their own,
  // which are called first so only the module's own scope is counted.
  const MODULES = [
    ['useDoneWindow', []],
    ['useAddDocumentModal', []],
    ['useNewTicketModal', ['useBoardView']],
    ['useBoardView', []],
    ['usePlanningCollapse', []],
  ];

  it.each(MODULES)('%s makes one detached scope on its first call and none on the next', async (name, warmed) => {
    vi.resetModules();
    const scopes = vi.fn();
    vi.doMock('vue', async (importOriginal) => {
      const actual = await importOriginal();
      return {
        ...actual,
        effectScope: (/** @type {boolean | undefined} */ detached) => (scopes(detached), actual.effectScope(detached)),
      };
    });
    try {
      const use = (await import(`@/composables/${name}.js`))[name];
      for (const shared of warmed) consumer((await import(`@/composables/${shared}.js`))[shared], true);
      const before = scopes.mock.calls.filter(([detached]) => detached === true).length;
      consumer(use, true);
      const first = scopes.mock.calls.filter(([detached]) => detached === true).length;
      consumer(use, true);
      const second = scopes.mock.calls.filter(([detached]) => detached === true).length;
      expect([first - before, second - first]).toEqual([1, 0]);
    } finally {
      vi.doUnmock('vue');
    }
  });
});
