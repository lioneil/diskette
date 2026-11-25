// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SprintChip from '@/components/shells/SprintChip.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';

const push = vi.hoisted(() => vi.fn());
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
const phone = vi.hoisted(() => ({ isPhone: null }));
vi.mock('@/composables/useMediaQuery.js', () => ({ useMediaQuery: () => phone.isPhone }));
vi.mock('@/api/sprints.js', () => ({
  listSprints: vi
    .fn()
    .mockResolvedValue([{ code: 'SPRINT-0002', name: 'Now', state: 'active', start: '2026-11-03', end: '2026-11-16' }]),
}));
vi.mock('@/api/meta.js', () => ({ getMeta: vi.fn().mockRejectedValue(new Error('offline')) }));

const sprint = { code: 'SPRINT-0002', name: 'Now', state: 'active', start: '2026-11-03', end: '2026-11-16' };

let app;
let root;

// Mounts the chip, opens its details and returns the chip's button.
async function open(isPhone) {
  phone.isPhone = ref(isPhone);
  useMeta().meta.value = { columns: [], today: '2026-11-03' };
  useSprints().sprints.value = [sprint];
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SprintChip) });
  app.mount(root);
  await nextTick();
  const chip = root.querySelector('button');
  chip.click();
  await vi.waitFor(() => expect(document.getElementById('sprint-details')).not.toBeNull());
  return chip;
}

const openPlanning = () =>
  [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Open Planning');

afterEach(() => {
  app?.unmount();
  root?.remove();
  useSprints().sprints.value = [];
  useMeta().meta.value = null;
  push.mockReset();
});

describe('SprintChip', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('closes the popover on Open Planning and returns focus to the chip', async () => {
    const chip = await open(false);
    openPlanning().click();
    await nextTick();
    expect(push).toHaveBeenCalledWith('/planning');
    expect(document.getElementById('sprint-details')).toBeNull();
    expect(document.activeElement).toBe(chip);
  });

  it('closes the bottom sheet on Open Planning and returns focus to the chip', async () => {
    const chip = await open(true);
    openPlanning().click();
    await nextTick();
    expect(push).toHaveBeenCalledWith('/planning');
    expect(document.getElementById('sprint-details')).toBeNull();
    expect(document.activeElement).toBe(chip);
  });
});
