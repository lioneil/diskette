// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import FieldChip from '@/components/ticket/FieldChip.vue';

let app;
const host = document.createElement('div');

// Renders the chip with the props into the host, and returns its trigger element.
function mount(props) {
  app = createApp({ render: () => h(FieldChip, props, () => 'In progress') });
  app.mount(host);
  return host.querySelector('[data-f="column"]');
}

afterEach(() => app?.unmount());

describe('FieldChip', () => {
  const items = [{ key: 'todo', label: 'To do' }];

  it('adds the shortcut to the tooltip of a menu chip', () => {
    const trigger = mount({ field: 'column', label: 'Status: In progress', items, shortcut: 'M' });
    expect(trigger.getAttribute('title')).toBe('Status: In progress (M)');
    expect(trigger.getAttribute('aria-keyshortcuts')).toBe('M');
    expect(trigger.getAttribute('aria-label')).toBe('Status: In progress');
  });

  it('adds a modifier shortcut as written', () => {
    const trigger = mount({ field: 'column', label: 'Status: In progress', items, shortcut: 'Shift+E' });
    expect(trigger.getAttribute('title')).toMatch(/\(Shift\+E\)$/);
  });

  it('keeps the tooltip without a shortcut', () => {
    const trigger = mount({ field: 'column', label: 'Status: In progress', items });
    expect(trigger.getAttribute('title')).toBe('Status: In progress');
    expect(trigger.hasAttribute('aria-keyshortcuts')).toBe(false);
  });

  it('shows no shortcut on a read-only chip', () => {
    const root = mount({ field: 'column', label: 'Status: In progress', readOnly: true, shortcut: 'M' });
    expect(root.getAttribute('title')).toBe('Status: In progress');
    expect(host.querySelector('[aria-keyshortcuts]')).toBeNull();
  });
});
