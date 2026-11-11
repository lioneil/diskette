// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.drawer.fields';

// A fresh copy of the module each time, since the choice is restored when it loads.
async function load() {
  vi.resetModules();
  const { useFieldsLayout } = await import('@/composables/useFieldsLayout.js');
  return useFieldsLayout();
}

describe('useFieldsLayout setting', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('is wrap with empty storage', async () => {
    expect((await load()).setting.value).toBe('wrap');
  });

  it('restores pane', async () => {
    localStorage.setItem(KEY, 'pane');
    expect((await load()).setting.value).toBe('pane');
  });

  it('falls back to wrap for an unknown value', async () => {
    localStorage.setItem(KEY, 'side');
    expect((await load()).setting.value).toBe('wrap');
  });

  it('falls back to wrap when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect((await load()).setting.value).toBe('wrap');
  });

  it('writes a change to storage', async () => {
    const fields = await load();
    fields.setting.value = 'pane';
    await nextTick();
    expect(localStorage.getItem(KEY)).toBe('pane');
  });

  it('keeps a change when storage throws', async () => {
    const fields = await load();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    fields.setting.value = 'pane';
    await nextTick();
    expect(fields.setting.value).toBe('pane');
  });

  it('shares one choice between callers', async () => {
    const first = await load();
    const { useFieldsLayout } = await import('@/composables/useFieldsLayout.js');
    first.setting.value = 'pane';
    expect(useFieldsLayout().setting.value).toBe('pane');
  });
});
