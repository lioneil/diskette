// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import LabelChip from '@/components/ticket/LabelChip.vue';

let app;
let root;

// Mounts a label chip with the props and returns the element that holds it.
function mount(props) {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(LabelChip, props) });
  app.mount(root);
  return root;
}

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('LabelChip', () => {
  it('draws its text on the chip', () => {
    expect(mount({ text: 'web' }).textContent).toContain('web');
  });

  it('names its remove button after its text when closable', () => {
    const button = mount({ text: 'web', closable: true }).querySelector('button');

    expect(button.getAttribute('aria-label')).toBe('Remove label web');
  });
});
