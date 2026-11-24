// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ updateSettings: vi.fn() }));
vi.mock('@/api/settings.js', () => api);

const refusal = Object.assign(new Error('only the machine serving this board can change its tickets'), {
  status: 403,
});

async function load(meta = { sprints: true }) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useToast } = await import('@/composables/useToast.js');
  const { useSprintsSetting } = await import('@/composables/useSprintsSetting.js');
  const shared = useMeta();
  shared.meta.value = meta;
  return { meta: shared.meta, toasts: useToast().toasts, ...useSprintsSetting() };
}

describe('the sprints setting', () => {
  beforeEach(() => {
    api.updateSettings.mockReset();
  });

  it('reads on before the meta loads', async () => {
    const { isUsingSprints, setUsingSprints } = await load(null);
    expect(isUsingSprints.value).toBe(true);
    await setUsingSprints(false);
    expect(api.updateSettings).not.toHaveBeenCalled();
  });

  it('follows the meta', async () => {
    const { isUsingSprints } = await load({ sprints: false });
    expect(isUsingSprints.value).toBe(false);
  });

  it('changes the meta before the server answers', async () => {
    api.updateSettings.mockReturnValue(new Promise(() => {}));
    const { meta, setUsingSprints } = await load();
    setUsingSprints(false);
    expect(meta.value.sprints).toBe(false);
    await Promise.resolve();
    expect(api.updateSettings).toHaveBeenCalledWith({ sprints: false });
  });

  it('toasts the change once saved', async () => {
    api.updateSettings.mockResolvedValue({ sprints: false });
    const { toasts, setUsingSprints } = await load();
    await setUsingSprints(false);
    expect(toasts.value.at(-1)).toMatchObject({ message: 'Sprints turned off', kind: 'success' });
    api.updateSettings.mockResolvedValue({ sprints: true });
    await setUsingSprints(true);
    expect(toasts.value.at(-1)).toMatchObject({ message: 'Sprints turned on', kind: 'success' });
  });

  it('puts the meta back and toasts the refusal', async () => {
    api.updateSettings.mockRejectedValue(refusal);
    const { meta, toasts, setUsingSprints } = await load();
    await setUsingSprints(false);
    expect(meta.value.sprints).toBe(true);
    expect(toasts.value.at(-1)).toMatchObject({ message: refusal.message, kind: 'warning' });
  });

  it('saves two quick toggles in order', async () => {
    let rejectFirst;
    api.updateSettings.mockReturnValueOnce(new Promise((_, reject) => (rejectFirst = reject)));
    api.updateSettings.mockResolvedValueOnce({ sprints: true });
    const { meta, toasts, setUsingSprints } = await load();
    const first = setUsingSprints(false);
    const second = setUsingSprints(true);
    await Promise.resolve();
    expect(api.updateSettings).toHaveBeenCalledTimes(1);
    rejectFirst(refusal);
    await Promise.all([first, second]);
    expect(api.updateSettings.mock.calls).toEqual([[{ sprints: false }], [{ sprints: true }]]);
    expect(meta.value.sprints).toBe(true);
    expect(toasts.value.filter((t) => t.kind === 'warning')).toHaveLength(1);
    expect(toasts.value.filter((t) => t.message === 'Sprints turned on')).toHaveLength(1);
  });
});
