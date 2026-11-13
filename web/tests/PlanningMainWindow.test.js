// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/usePlanning.js', () => ({ usePlanning: () => ({ state: ref('loading'), reload: () => {} }) }));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ code: ref(''), close: () => {} }) }));

let app;
let root;

// Mounts a fresh page on a board the user can write to, with the board's modules freshly loaded.
async function mount() {
  vi.resetModules();
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/work/a', can_write: true, columns: [], team: [] };
  const PlanningMainWindow = (await import('@/components/planning/PlanningMainWindow.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(PlanningMainWindow) });
  app.mount(root);
  await nextTick();
}

// The text a screen reader reads from the button: its content, with aria-hidden subtrees skipped.
function accessibleName(button) {
  const pieces = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      pieces.push(node.textContent);
    } else if (node.nodeType === 1 && node.getAttribute('aria-hidden') !== 'true') {
      node.childNodes.forEach(walk);
      pieces.push(' ');
    }
  };
  walk(button);
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

describe('PlanningMainWindow Plan a sprint button', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('is named Plan a sprint and names its key', async () => {
    await mount();
    const button = root.querySelector('.planning-main-window-plan');
    expect(button.querySelector('kbd, .kbd')).not.toBeNull();
    expect(accessibleName(button)).toBe('Plan a sprint');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('N');
  });
});
