// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';

const api = vi.hoisted(() => ({ listSprints: vi.fn() }));
vi.mock('@/api/sprints.js', () => api);
const getMeta = vi.hoisted(() => vi.fn());
vi.mock('@/api/meta.js', () => ({ getMeta }));

const sprint = { code: 'SPRINT-0002', name: 'Now', state: 'active', start: '2026-11-03', end: '2026-11-16' };

let scope;

async function load() {
  vi.resetModules();
  api.listSprints.mockResolvedValue([sprint]);
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useSprintChip } = await import('@/composables/useSprintChip.js');
  useMeta().meta.value = { columns: [], today: '2026-11-03' };
  useSprints().sprints.value = [sprint];
  scope = effectScope();
  const chip = scope.run(() => useSprintChip(ref(document.createElement('button')), ref(null)));
  return chip;
}

describe('the app bar chip', () => {
  beforeEach(() => {
    getMeta.mockReset();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 2, 9, 0));
  });
  afterEach(() => {
    scope?.stop();
    vi.useRealTimers();
  });

  it("counts the chip's days from the server's today", async () => {
    const { days, label } = await load();
    expect(days.value.text).toBe('13 days left');
    expect(label.value.endsWith(', 13 days left')).toBe(true);
  });

  it('reads the meta again when the details open', async () => {
    getMeta.mockResolvedValue({ columns: [], today: '2026-11-04' });
    const { days, toggle } = await load();
    toggle();
    await vi.waitFor(() => expect(days.value.text).toBe('12 days left'));
  });

  it('keeps the last meta when the read on opening fails', async () => {
    getMeta.mockRejectedValue(new Error('offline'));
    const { days, toggle } = await load();
    toggle();
    await vi.waitFor(() => expect(getMeta).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(days.value.text).toBe('13 days left');
  });
});
