// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import CloseButton from '@/components/controls/CloseButton.vue';

let app;
let root;

// Mounts a close button with the attributes and returns its button.
function mount(attrs) {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(CloseButton, attrs) });
  app.mount(root);
  return root.querySelector('button');
}

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('CloseButton', () => {
  it('is named Close with no name given', () => {
    expect(mount({}).getAttribute('aria-label')).toBe('Close');
  });

  it('takes the name a caller gives', () => {
    expect(mount({ 'aria-label': 'Close ticket' }).getAttribute('aria-label')).toBe('Close ticket');
  });
});
