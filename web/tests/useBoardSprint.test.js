// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

const SPRINTS = [
  { code: 'SPRINT-0001', state: 'closed' },
  { code: 'SPRINT-0002', state: 'active' },
];

// A fresh copy of the modules each time, since the shared state is created when they load.
async function load({ meta = { sprints: true }, sprints = SPRINTS, isLoaded = true } = {}) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoardSprint } = await import('@/composables/useBoardSprint.js');
  useMeta().meta.value = meta;
  useSprints().sprints.value = sprints;
  useSprints().isLoaded.value = isLoaded;
  return useBoardSprint();
}

describe('useBoardSprint', () => {
  it('scopes the board to the active sprint', async () => {
    const { sprint, isInScope } = await load();
    expect(sprint.value.code).toBe('SPRINT-0002');
    expect(isInScope({ sprint: 'SPRINT-0002' })).toBe(true);
    expect(isInScope({ sprint: 'SPRINT-0001' })).toBe(false);
    expect(isInScope({})).toBe(false);
  });

  it('scopes nothing with no active sprint', async () => {
    const { sprint, isInScope } = await load({ sprints: [SPRINTS[0]] });
    expect(sprint.value).toBeNull();
    expect(isInScope({ sprint: 'SPRINT-0001' })).toBe(true);
    expect(isInScope({})).toBe(true);
  });

  it('scopes nothing while sprints are off, even with a sprint active', async () => {
    const { sprint, isInScope, isMissing } = await load({ meta: { sprints: false } });
    expect(sprint.value).toBeNull();
    expect(isInScope({ sprint: 'SPRINT-0001' })).toBe(true);
    expect(isInScope({})).toBe(true);
    expect(isMissing.value).toBe(false);
  });

  it('is missing only while sprints are on, loaded and none is active', async () => {
    expect((await load({ sprints: [SPRINTS[0]] })).isMissing.value).toBe(true);
    expect((await load()).isMissing.value).toBe(false);
    expect((await load({ sprints: [], isLoaded: false })).isMissing.value).toBe(false);
    expect((await load({ meta: { sprints: false }, sprints: [] })).isMissing.value).toBe(false);
  });

  it('is not missing before the meta loads', async () => {
    const { isMissing } = await load({ meta: null, sprints: [SPRINTS[0]] });
    expect(isMissing.value).toBe(false);
  });

  it('scopes nothing before the meta loads, even with a sprint active', async () => {
    const { sprint, isInScope } = await load({ meta: null });
    expect(sprint.value).toBeNull();
    expect(isInScope({ sprint: 'SPRINT-0001' })).toBe(true);
  });
});
