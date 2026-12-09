// @vitest-environment happy-dom
import { createApp } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import SprintProgress from '@/components/shells/SprintProgress.vue';

let app;
let root;

// Mounts the progress with 3 of 8 points done and no time tick.
beforeEach(() => {
  root = document.createElement('div');
  app = createApp(SprintProgress, {
    sprint: { done_points: 3, scope_points: 8 },
    days: { text: '', late: false, pace: null },
  });
  app.mount(root);
});

afterEach(() => app.unmount());

describe('SprintProgress', () => {
  it('puts its bar in the sprint fill class', () => {
    expect(root.querySelector('.progress-bar').classList.contains('sprint-progress-bar')).toBe(true);
  });

  it('keeps the bar a success bar by attribute', () => {
    expect(root.querySelector('.progress-bar').getAttribute('data-color')).toBe('success');
  });

  it('fills the bar to the share of points done', () => {
    expect(root.querySelector('.progress-bar-fill').style.width).toBe('37.5%');
  });
});
