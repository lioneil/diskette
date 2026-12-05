// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import FieldChip from '@/components/ticket/FieldChip.vue';

let app;
let chip;
const host = document.createElement('div');

// Renders the chip with the props into the host, and returns its trigger element.
function mount(props) {
  app = createApp({ render: () => h(FieldChip, { ...props, ref: (el) => (chip = el) }, () => 'In progress') });
  app.mount(host);
  return host.querySelector('[data-field="column"]');
}

afterEach(() => app?.unmount());

describe('FieldChip', () => {
  const items = [{ key: 'todo', label: 'To do' }];

  it('draws the outline variant by default', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items });
    expect(trigger.classList).toContain('field-chip-variant-outline');
  });

  it('draws the ghost variant when asked', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items, variant: 'ghost' });
    expect(trigger.classList).toContain('field-chip-variant-ghost');
    expect(trigger.classList).not.toContain('field-chip-variant-outline');
  });

  it('adds the shortcut to the tooltip of a menu chip', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items, shortcut: 'M' });
    expect(trigger.getAttribute('title')).toBe('Status: In progress (M)');
    expect(trigger.getAttribute('aria-keyshortcuts')).toBe('M');
    expect(trigger.getAttribute('aria-label')).toBe('Status: In progress');
  });

  it('adds a modifier shortcut as written', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items, shortcut: 'Shift+E' });
    expect(trigger.getAttribute('title')).toMatch(/\(Shift\+E\)$/);
  });

  it('keeps the tooltip without a shortcut', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items });
    expect(trigger.getAttribute('title')).toBe('Status: In progress');
    expect(trigger.hasAttribute('aria-keyshortcuts')).toBe(false);
  });

  it('shows no shortcut on a read-only chip', () => {
    const root = mount({ field: 'column', ariaLabel: 'Status: In progress', readOnly: true, shortcut: 'M' });
    expect(root.getAttribute('title')).toBe('Status: In progress');
    expect(host.querySelector('[aria-keyshortcuts]')).toBeNull();
  });

  it('opens its menu when open() is called', async () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    chip.open();
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('does nothing on open() when read-only', async () => {
    mount({ field: 'column', ariaLabel: 'Status: In progress', readOnly: true });
    expect(() => chip.open()).not.toThrow();
    await nextTick();
    expect(host.querySelector('[aria-expanded]')).toBeNull();
  });

  it('pulls the chip left when flush', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items, flush: true });
    expect(trigger.classList).toContain('field-chip-flush');
  });

  it('is not pulled left by default', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items });
    expect(trigger.classList).not.toContain('field-chip-flush');
  });

  it('pulls a read-only chip left when flush', () => {
    const root = mount({ field: 'column', ariaLabel: 'Status: In progress', readOnly: true, flush: true });
    expect(root.classList).toContain('field-chip-flush');
  });

  it('fills the width it is in when block', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items, block: true });
    expect(trigger.classList).toContain('field-chip-block');
  });

  it('keeps its content width by default', () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status: In progress', items });
    expect(trigger.classList).not.toContain('field-chip-block');
  });

  it('lays a read-only block chip out as a block', () => {
    const root = mount({ field: 'column', ariaLabel: 'Status: In progress', readOnly: true, block: true });
    expect(root.classList).toContain('field-chip-block');
  });

  it('emits open when pressed without items', () => {
    const opened = [];
    mount({ field: 'labels', ariaLabel: 'Labels: none', onOpen: () => opened.push('open') });
    host.querySelector('button').click();
    expect(opened).toEqual(['open']);
  });

  it('emits open when items is null', () => {
    const opened = [];
    mount({ field: 'labels', ariaLabel: 'Labels: none', items: null, onOpen: () => opened.push('open') });
    host.querySelector('button').click();
    expect(opened).toEqual(['open']);
  });

  it('forwards a named search field to its menu', async () => {
    const trigger = mount({
      field: 'column',
      ariaLabel: 'Status',
      items,
      searchable: true,
      searchAriaLabel: 'Search statuses',
    });
    trigger.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('input[aria-label="Search statuses"]')).not.toBeNull();
  });

  it('draws no field by default, or on a chip that links', async () => {
    const trigger = mount({ field: 'column', ariaLabel: 'Status', items });
    trigger.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('input[aria-label]')).toBeNull();
    app.unmount();
    mount({
      field: 'column',
      ariaLabel: 'Status',
      items,
      to: '/x',
      searchable: true,
      searchAriaLabel: 'Search statuses',
    });
    expect(document.body.querySelector('input[aria-label="Search statuses"]')).toBeNull();
  });
});
