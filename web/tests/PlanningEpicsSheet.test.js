// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import autofocus from '@/directives/autofocus.js';

let app;
let overlays;
let open;

// Mounts the sheet over a project with epics, with the modules freshly loaded, and leaves it closed.
async function mount() {
  vi.resetModules();
  localStorage.clear();
  window.matchMedia = () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/work/a', can_write: true, columns: [{ name: 'todo' }], team: [] };
  const { useBoard } = await import('@/composables/useBoard.js');
  useBoard().tickets.value = [
    { code: 'E-1', title: 'Plan sprints', column: 'todo', type: 'epic', rank: 1 },
    { code: 'E-2', title: 'Ship board', column: 'todo', type: 'epic', rank: 2 },
  ];
  overlays = document.createElement('div');
  overlays.id = 'overlays';
  document.body.append(overlays);
  const PlanningEpicsSheet = (await import('@/components/planning/PlanningEpicsSheet.vue')).default;
  open = ref(false);
  app = createApp({ render: () => h(PlanningEpicsSheet, { open: open.value, state: 'ready' }) });
  app.directive('autofocus', autofocus);
  app.mount(document.createElement('div'));
  await nextTick();
}

const settle = async () => {
  for (let i = 0; i < 5; i += 1) await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

afterEach(() => {
  app?.unmount();
  overlays?.remove();
});

describe('PlanningEpicsSheet', () => {
  it('puts focus on the close button when it opens with no search waiting', async () => {
    await mount();
    open.value = true;
    await settle();
    expect(document.activeElement).toBe(overlays.querySelector('[data-epics-close]'));
  });

  it("puts focus in the card's search field, not on the close button, when a search request waits", async () => {
    await mount();
    const { usePlanningEpicsSearch } = await import('@/composables/usePlanningEpicsSearch.js');
    const { usePlanningEpicsSheetState } = await import('@/composables/usePlanningEpicsSheetState.js');
    usePlanningEpicsSheetState().wide.value = false;
    usePlanningEpicsSearch().canSearch.value = true;
    expect(usePlanningEpicsSearch().request()).toBe(true);
    const focused = [];
    const onFocusin = (e) => focused.push(e.target);
    document.addEventListener('focusin', onFocusin);
    open.value = true;
    await settle();
    document.removeEventListener('focusin', onFocusin);
    const field = overlays.querySelector('input[aria-label="Search epics"]');
    expect(field).not.toBeNull();
    expect(document.activeElement).toBe(field);
    expect(focused).not.toContain(overlays.querySelector('[data-epics-close]'));
  });
});
