// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BoardSprintBanner from '@/components/board/BoardSprintBanner.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useToast } from '@/composables/useToast.js';

const api = vi.hoisted(() => ({ updateSettings: vi.fn() }));
vi.mock('@/api/settings.js', () => api);
vi.mock('@/api/sprints.js', () => ({ listSprints: vi.fn().mockResolvedValue([]) }));

const COPY = 'Sprints turned off. Turn them on again in Settings.';
const { meta } = useMeta();
const { close } = useSprintDialog();

let app;
let root;
let off;

// Mounts the banner and collects the events it emitted.
async function mount() {
  off = vi.fn();
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(BoardSprintBanner, { onOff: off }) });
  app.mount(root);
  await nextTick();
}

const labels = () => [...root.querySelectorAll('button')].map((b) => b.textContent.trim());
const press = (label) => [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === label).click();

beforeEach(() => {
  meta.value = { can_write: true, sprints: true };
  api.updateSettings.mockReset();
  api.updateSettings.mockResolvedValue({ sprints: false });
});

afterEach(() => {
  close();
  app?.unmount();
  root?.remove();
  meta.value = null;
});

describe('BoardSprintBanner', () => {
  it('titles the banner and says what the board shows', async () => {
    await mount();
    const banner = root.querySelector('[role="status"]');
    expect(banner.textContent).toContain('No active sprint');
    expect(banner.textContent).toContain('The board shows every ticket until a sprint starts.');
  });

  it('offers Plan a sprint and Turn off sprints with write access', async () => {
    await mount();
    expect(labels()).toEqual(['Plan a sprint', 'Turn off sprints']);
  });

  it('colors both buttons info, in the soft variant', async () => {
    await mount();
    for (const button of root.querySelectorAll('button')) {
      expect(button.dataset.color).toBe('info');
      expect(button.classList.contains('button-variant-soft')).toBe(true);
    }
  });

  it('shows no button to a viewer', async () => {
    meta.value = { can_write: false, sprints: true };
    await mount();
    expect(root.querySelector('[role="status"]').textContent).toContain('No active sprint');
    expect(labels()).toEqual([]);
  });

  it('opens the Plan a sprint dialog', async () => {
    await mount();
    expect(useSprintDialog().isOpen.value).toBe(false);
    press('Plan a sprint');
    await nextTick();
    expect(useSprintDialog().isOpen.value).toBe(true);
  });

  it('turns sprints off with its toast and emits off', async () => {
    await mount();
    press('Turn off sprints');
    await nextTick();
    expect(api.updateSettings).toHaveBeenCalledWith({ sprints: false });
    expect(off).toHaveBeenCalledTimes(1);
    expect(meta.value.sprints).toBe(false);
    const { toasts } = useToast();
    await vi.waitFor(() => expect(JSON.stringify(toasts.value)).toContain(COPY));
  });

  it('sends one save when Turn off sprints is pressed twice', async () => {
    await mount();
    press('Turn off sprints');
    press('Turn off sprints');
    await nextTick();
    // A second save waits for the first to be answered, so let every queued save run before counting.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(api.updateSettings).toHaveBeenCalledTimes(1);
    expect(api.updateSettings).toHaveBeenCalledWith({ sprints: false });
  });
});
