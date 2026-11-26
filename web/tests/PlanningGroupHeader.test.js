// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import PlanningGroupHeader from '@/components/planning/PlanningGroupHeader.vue';

let app;
let root;

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('PlanningGroupHeader', () => {
  it('names the chevron after toggle-aria-label', () => {
    root = document.createElement('div');
    document.body.append(root);
    app = createApp({
      render: () =>
        h(PlanningGroupHeader, {
          id: 'group',
          title: 'Backlog',
          controls: 'rows',
          'toggle-aria-label': 'Collapse Backlog',
        }),
    });
    app.mount(root);

    expect(root.querySelector('[data-chevron]').getAttribute('aria-label')).toBe('Collapse Backlog');
  });
});
