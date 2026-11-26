// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SortControl from '@/components/board/SortControl.vue';

let app;
let root;

// Mounts a sort control with the props and returns its button.
function mount(props) {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SortControl, { items: [{ key: 'rank', label: 'Rank' }], ...props }) });
  app.mount(root);
  return root.querySelector('button');
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
});

describe('SortControl', () => {
  it('draws its text on the button', () => {
    expect(mount({ text: 'Updated' }).textContent).toContain('Updated');
  });

  it('names the button after its text and direction', () => {
    expect(mount({ text: 'Updated', direction: 'desc' }).getAttribute('aria-label')).toBe(
      'Sort by Updated, descending',
    );
  });
});
