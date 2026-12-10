// @vitest-environment happy-dom
import { createApp } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import { useTheme } from '@/composables/useTheme.js';

let app;
let root;

// Mounts the progress with 3 of 8 points done and no time tick.
function mount() {
  root = document.createElement('div');
  app = createApp(SprintProgress, {
    sprint: { done_points: 3, scope_points: 8 },
    days: { text: '', late: false, pace: null },
  });
  app.mount(root);
}

afterEach(() => {
  app.unmount();
  useTheme().setTheme('system');
});

describe('SprintProgress', () => {
  it('draws a success bar in Light', () => {
    useTheme().setTheme('light');
    mount();

    expect(root.querySelector('.progress-bar').getAttribute('data-color')).toBe('success');
  });

  it('draws a success bar in Dark', () => {
    useTheme().setTheme('dark');
    mount();

    expect(root.querySelector('.progress-bar').getAttribute('data-color')).toBe('success');
  });

  it('draws a primary bar in a retro theme', () => {
    useTheme().setTheme('retro-light');
    mount();

    expect(root.querySelector('.progress-bar').getAttribute('data-color')).toBe('primary');
  });

  it('fills the bar to the share of points done', () => {
    mount();

    expect(root.querySelector('.progress-bar-fill').style.width).toBe('37.5%');
  });
});
