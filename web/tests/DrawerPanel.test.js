// @vitest-environment happy-dom
import { createApp, h, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';

let app;
let root;

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('DrawerPanel', () => {
  it('names its resize handle after handle-aria-label', () => {
    root = document.createElement('div');
    document.body.append(root);
    const panel = { width: ref(300), max: ref(600), min: 200, isDragging: ref(false) };
    app = createApp({ render: () => h(DrawerPanel, { panel, 'handle-aria-label': 'Resize the ticket drawer' }) });
    app.mount(root);

    expect(root.querySelector('[role="separator"]').getAttribute('aria-label')).toBe('Resize the ticket drawer');
  });
});
