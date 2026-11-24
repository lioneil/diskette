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

  it('toasts the given message after a successful save', async () => {
    api.updateSettings.mockResolvedValue({ sprints: false });
    const { toasts, setUsingSprints } = await load();
    await setUsingSprints(false, 'Sprints turned off. Turn them on again in Settings.');
    expect(toasts.value.map((t) => t.message)).toEqual(['Sprints turned off. Turn them on again in Settings.']);
    expect(toasts.value.at(-1).kind).toBe('success');
  });

  it("toasts the server's message, not the given one, when the save is refused", async () => {
    api.updateSettings.mockRejectedValue(refusal);
    const { toasts, setUsingSprints } = await load();
    await setUsingSprints(false, 'Sprints turned off. Turn them on again in Settings.');
    expect(toasts.value.map((t) => t.message)).toEqual([refusal.message]);
    expect(toasts.value.at(-1).kind).toBe('warning');
  });

  it('gives the message to its own save only', async () => {
    api.updateSettings.mockResolvedValueOnce({ sprints: false });
    api.updateSettings.mockResolvedValueOnce({ sprints: true });
    const { toasts, setUsingSprints } = await load();
    await Promise.all([
      setUsingSprints(false, 'Sprints turned off. Turn them on again in Settings.'),
      setUsingSprints(true),
    ]);
    expect(toasts.value.map((t) => t.message)).toEqual([
      'Sprints turned off. Turn them on again in Settings.',
      'Sprints turned on',
    ]);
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

  it("ends on the server's value when two quick toggles are refused", async () => {
    api.updateSettings.mockRejectedValue(refusal);
    const { meta, setUsingSprints } = await load();
    await Promise.all([setUsingSprints(false), setUsingSprints(true)]);
    expect(meta.value.sprints).toBe(true);
  });

  it('ends on the last saved value when the first of three toggles is refused', async () => {
    api.updateSettings.mockRejectedValueOnce(refusal);
    api.updateSettings.mockResolvedValueOnce({ sprints: true });
    api.updateSettings.mockResolvedValueOnce({ sprints: false });
    const { meta, setUsingSprints } = await load();
    await Promise.all([setUsingSprints(false), setUsingSprints(true), setUsingSprints(false)]);
    expect(meta.value.sprints).toBe(false);
  });

  it('keeps the saved value when the meta is read during a save', async () => {
    let resolveSave;
    api.updateSettings.mockReturnValue(new Promise((resolve) => (resolveSave = resolve)));
    const { meta, setUsingSprints } = await load();
    const saving = setUsingSprints(false);
    meta.value = { sprints: true };
    resolveSave({ sprints: false });
    await saving;
    expect(meta.value.sprints).toBe(false);
  });

  it('ends off when a toggle from off is refused', async () => {
    api.updateSettings.mockRejectedValue(refusal);
    const { meta, setUsingSprints } = await load({ sprints: false });
    await setUsingSprints(true);
    expect(meta.value.sprints).toBe(false);
  });

  it("ends on the server's answer when it differs from the request", async () => {
    api.updateSettings.mockResolvedValue({ sprints: true });
    const { meta, setUsingSprints } = await load();
    await setUsingSprints(false);
    expect(meta.value.sprints).toBe(true);
  });
});
