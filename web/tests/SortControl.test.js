// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SortControl from '@/components/controls/SortControl.vue';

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

  it('draws the box on Done last and the tick on the radio rows', async () => {
    const button = mount({
      items: [
        { key: 'rank', label: 'Rank', role: 'menuitemradio', checked: true },
        { key: 'done-last', label: 'Done last', role: 'menuitemcheckbox', checked: true },
      ],
    });
    button.click();
    await nextTick();
    const radio = document.body.querySelector('[role="menuitemradio"]');
    const check = document.body.querySelector('[role="menuitemcheckbox"]');
    expect(radio.querySelector('input')).toBeNull();
    expect(radio.querySelector('.drop-menu-row-tick')).not.toBeNull();
    expect(check.querySelector('input[type="checkbox"]').checked).toBe(true);
    expect(check.querySelector('.drop-menu-row-tick')).toBeNull();
  });
});
