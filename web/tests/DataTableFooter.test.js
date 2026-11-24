// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import DataTableFooter from '@/components/display/DataTableFooter.vue';

let app;
const host = document.createElement('div');
document.body.append(host);

// Mounts the footer with the props and listeners into the host.
function mount(props = {}, listeners = {}) {
  app = createApp({
    render: () =>
      h(DataTableFooter, {
        page: 2,
        itemsPerPage: 50,
        itemsPerPageOptions: [25, 50, 100],
        itemsLength: 183,
        pageCount: 4,
        ...props,
        ...listeners,
      }),
  });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => {
  app?.unmount();
  app = null;
  host.innerHTML = '';
});

describe('the table footer component', () => {
  it('shows the range', () => {
    const el = mount();
    expect(el.querySelector('.data-table-footer-range').textContent).toBe('51 to 100 of 183');
  });

  it('leaves out the Pagination on one page', () => {
    const el = mount({ page: 1, itemsLength: 40, pageCount: 1 });
    expect(el.querySelector('nav[aria-label="Pagination"]')).toBeNull();
    expect(el.querySelector('.data-table-footer-range').textContent).toBe('1 to 40 of 40');
  });

  it('emits update:page from the Pagination', async () => {
    const seen = [];
    const el = mount({}, { 'onUpdate:page': (p) => seen.push(p) });
    el.querySelector('[aria-label="Next page"]').click();
    await nextTick();
    expect(seen).toEqual([3]);
  });

  it("emits update:itemsPerPage as a number from the menu's pick and step", async () => {
    const seen = [];
    const el = mount({}, { 'onUpdate:itemsPerPage': (n) => seen.push(n) });
    const button = el.querySelector('.select-field button');
    button.click();
    await nextTick();
    const row = [...document.querySelectorAll('[role="menuitemradio"]')].find((r) => r.textContent.trim() === '25');
    row.click();
    await nextTick();
    expect(seen).toEqual([25]);
    button.focus();
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    await nextTick();
    expect(seen).toEqual([25, 25]);
  });
});
