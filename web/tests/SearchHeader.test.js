// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import autofocus from '@/directives/autofocus.js';

let app;
let query;
const host = document.createElement('div');
document.body.appendChild(host);

// Reduced motion on, so the field opens and closes at once and happy-dom needs no animation.
beforeEach(() => {
  window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
});

afterEach(() => app?.unmount());

// Mounts the search header with the model, the default slot `Board` and the `append` slot `Menus`.
function mount(initial = '', props = {}, slots = { default: () => 'Board', append: () => 'Menus' }) {
  query = ref(initial);
  app = createApp({
    render: () =>
      h(
        SearchHeader,
        {
          label: 'Filter by code or title',
          shortcut: '/',
          modelValue: query.value,
          'onUpdate:modelValue': (v) => (query.value = v),
          ...props,
        },
        slots,
      ),
  });
  app.directive('autofocus', autofocus);
  app.mount(host);
  return host.firstElementChild;
}

const settle = async () => {
  await nextTick();
  await nextTick();
};
const searchButton = () => host.querySelector('[data-component="SearchHeaderButton"]');
const input = () => host.querySelector('input');
const clearButton = () => host.querySelector('[aria-label="Clear search"]');
const closedFace = () => host.querySelector('.search-header-closed');
const hidden = (el) => el.style.display === 'none';

describe('SearchHeader', () => {
  it('shows the slots and a named button while closed', () => {
    mount();
    const button = searchButton();
    expect(button.getAttribute('aria-label')).toBe('Filter by code or title');
    expect(button.getAttribute('title')).toBe('Filter by code or title (/)');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('/');
    expect(hidden(closedFace())).toBe(false);
    expect(closedFace().textContent).toContain('Board');
    expect(closedFace().textContent).toContain('Menus');
    expect(input()).toBe(null);
  });

  it('opens with focus in the field when the button is clicked', async () => {
    mount();
    searchButton().click();
    await settle();
    expect(hidden(closedFace())).toBe(true);
    expect(input().getAttribute('aria-label')).toBe('Filter by code or title');
    expect(document.activeElement).toBe(input());
    expect(input().placeholder).toBe('Filter by code or title');
  });

  it('opens on "/"', async () => {
    mount();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await settle();
    expect(document.activeElement).toBe(input());
  });

  it('keeps the field open and focused on "/" while open with text, with no second open', async () => {
    mount('pla');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await settle();
    expect(input().value).toBe('pla');
    expect(host.querySelectorAll('input').length).toBe(1);
    expect(document.activeElement).toBe(input());
  });

  it('starts open when the query is set', () => {
    mount('pla');
    expect(input().value).toBe('pla');
  });

  it('empties the field and keeps it open on clear with text', async () => {
    mount();
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    clearButton().click();
    await settle();
    expect(query.value).toBe('');
    expect(input()).not.toBe(null);
    expect(document.activeElement).toBe(input());
  });

  it('closes and focuses the button on clear with no text', async () => {
    mount();
    searchButton().click();
    await settle();
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: clearButton() }));
    await settle();
    expect(input()).not.toBe(null);
    clearButton().click();
    await settle();
    expect(input()).toBe(null);
    expect(hidden(closedFace())).toBe(false);
    expect(document.activeElement).toBe(searchButton());
  });

  it('closes with an empty query on Escape and focuses the button', async () => {
    mount();
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    await settle();
    expect(query.value).toBe('');
    expect(input()).toBe(null);
    expect(document.activeElement).toBe(searchButton());
    expect(event.defaultPrevented).toBe(true);
  });

  it('closes when focus leaves an empty field', async () => {
    mount();
    searchButton().click();
    await settle();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    await settle();
    expect(input()).toBe(null);
    expect(document.activeElement).not.toBe(searchButton());
    outside.remove();
  });

  it('stays open when focus leaves a field with text', async () => {
    mount();
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    await settle();
    expect(input()).not.toBe(null);
    outside.remove();
  });

  it('works without PageHeader', async () => {
    const el = mount('', {}, { default: () => 'Epics', append: () => '+' });
    expect(el.classList.contains('search-header')).toBe(true);
    searchButton().click();
    await settle();
    expect(input()).not.toBe(null);
  });
});
