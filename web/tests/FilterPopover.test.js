// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import FilterPopover from '@/components/board/FilterPopover.vue';

let app;
let root;

// Mounts a filter menu with the props, opens it from its button, and returns the body holding its teleported panel.
async function open(props) {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  root = document.createElement('div');
  document.body.append(root);
  const selection = ref([]);
  app = createApp({
    render: () =>
      h(FilterPopover, {
        text: 'Menu',
        modelValue: selection.value,
        'onUpdate:modelValue': (v) => (selection.value = v),
        ...props,
      }),
  });
  app.mount(root);
  root.querySelector('button').click();
  await nextTick();
  await nextTick();
  return document.body;
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
});

describe('FilterPopover', () => {
  it('draws its text on the button', async () => {
    await open({ text: 'Priority', options: [] });

    expect(root.querySelector('button').textContent).toContain('Priority');
  });

  it('draws a type glyph in a Type option', async () => {
    const body = await open({ options: [{ value: 'bug', label: 'bug', type: 'bug' }] });
    const row = body.querySelector('[role^="menuitem"]');
    expect(row.textContent).toContain('bug');
    expect(row.querySelector('svg')).not.toBe(null);
  });

  it('draws its noDataText as the one row of a menu with no options', async () => {
    const body = await open({ options: [], noDataText: 'No labels' });
    const rows = body.querySelectorAll('.drop-menu-empty');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('No labels');
  });

  const three = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ];

  it('shows a named search field when searchable', async () => {
    const body = await open({ options: three, searchable: true, searchAriaLabel: 'Search labels' });
    expect(body.querySelector('input').getAttribute('aria-label')).toBe('Search labels');
  });

  it('shows no field by default', async () => {
    const body = await open({ options: three });
    expect(body.querySelector('input[type="search"], input[aria-label]')).toBeNull();
  });

  it('ticks every listed label from Select all, unticks them from Deselect all, and stays open', async () => {
    const body = await open({ options: three, searchable: true, searchAriaLabel: 'Search labels' });
    const selectAll = () => body.querySelector('[role="menuitemcheckbox"]');
    expect(selectAll().textContent).toContain('Select all');
    selectAll().click();
    await nextTick();
    expect(root.textContent).toContain('3');
    expect(body.querySelector('[role="menu"]')).not.toBeNull();
    expect(selectAll().textContent).toContain('Deselect all');
    selectAll().click();
    await nextTick();
    expect(selectAll().textContent).toContain('Select all');
  });

  it('adds only the matches of a query from Select all', async () => {
    const body = await open({ options: three, searchable: true, searchAriaLabel: 'Search labels' });
    const input = body.querySelector('input');
    input.value = 'ta';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    body.querySelector('[role="menuitemcheckbox"]').click();
    await nextTick();
    const badge = root.querySelector('button').textContent;
    expect(badge).toContain('1');
  });
});
