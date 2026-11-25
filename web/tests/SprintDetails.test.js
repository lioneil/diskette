// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SprintDetails from '@/components/shells/SprintDetails.vue';

const push = vi.hoisted(() => vi.fn());
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));

const sprint = {
  code: 'SPRINT-0006',
  name: 'Sprint 6',
  start: '2026-11-23',
  end: '2026-12-06',
  goal: 'Ship the sprint board',
  done_points: 3,
  scope_points: 21,
};
const days = { text: '9 days left', short: '9d', late: false, pace: 0.2 };

let app;
let root;

// Mounts the details and returns the events they emitted.
async function mount() {
  const navigate = vi.fn();
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SprintDetails, { sprint, days, onNavigate: navigate }) });
  app.mount(root);
  await nextTick();
  return navigate;
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  push.mockReset();
});

describe('SprintDetails', () => {
  it('shows one button, Open Planning', async () => {
    await mount();
    const buttons = root.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent.trim()).toBe('Open Planning');
  });

  it('opens Planning and says so', async () => {
    const navigate = await mount();
    root.querySelector('button').click();
    await nextTick();
    expect(push).toHaveBeenCalledWith('/planning');
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});
