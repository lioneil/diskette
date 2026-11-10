// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';

let app;
const host = document.createElement('div');

// Renders the component with the props and slots into the host, and returns its root element.
function mount(component, props, slots) {
  app = createApp({ render: () => h(component, props, slots) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('List', () => {
  it('renders a ul with the list class', () => {
    const el = mount(List, {});
    expect(el.tagName).toBe('UL');
    expect(el.className).toBe('list');
  });

  it('lays out a row when direction is row', () => {
    expect(mount(List, { direction: 'row' }).classList.contains('list-direction-row')).toBe(true);
    expect(mount(List, {}).classList.contains('list-direction-row')).toBe(false);
  });

  it('keeps the row class when the list also has a gap', () => {
    const el = mount(List, { direction: 'row', gap: 'x-small' });
    expect(el.classList.contains('list-direction-row')).toBe(true);
    expect(el.classList.contains('list-gap-x-small')).toBe(true);
  });

  it('renders an ol when tag is ol', () => {
    expect(mount(List, { tag: 'ol' }).tagName).toBe('OL');
  });

  it('renders a list item with a title and a subtitle', () => {
    const el = mount(List, {}, { default: () => h(ListItem, { title: 'Board', subtitle: 'Kanban' }) });
    const item = el.querySelector('li.list-item');
    expect(item).not.toBeNull();
    expect(item.querySelector('.list-item-title').textContent).toBe('Board');
    expect(item.querySelector('.list-item-subtitle').textContent).toBe('Kanban');
  });

  it('draws no title or subtitle element when they are empty', () => {
    const el = mount(ListItem, {});
    expect(el.querySelector('.list-item-title')).toBeNull();
    expect(el.querySelector('.list-item-subtitle')).toBeNull();
  });

  it('renders the slot after the title', () => {
    const el = mount(ListItem, { title: 'Board' }, { default: () => h('b') });
    expect(el.firstElementChild.className).toBe('list-item-title');
    expect(el.lastElementChild.tagName).toBe('B');
  });

  it('passes aria and data attributes to the list root', () => {
    const el = mount(List, { 'aria-label': 'Views', 'data-component': 'list' });
    expect(el.getAttribute('aria-label')).toBe('Views');
    expect(el.getAttribute('data-component')).toBe('list');
  });

  it('passes aria and data attributes to the list item root', () => {
    const el = mount(ListItem, { 'aria-label': 'Board', 'data-component': 'list-item' });
    expect(el.getAttribute('aria-label')).toBe('Board');
    expect(el.getAttribute('data-component')).toBe('list-item');
  });
});
