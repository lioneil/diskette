// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import DataTable from '@/components/display/DataTable.vue';

let app;
const host = document.createElement('div');
document.body.append(host);

const headers = [
  { key: 'code', title: 'Code', primary: true },
  { key: 'title', title: 'Title' },
  { key: 'points', title: 'Points', align: 'end', stackHidden: true },
];
const items = [
  { id: 'a', code: 'DEV-0002', title: 'Beta', points: 3 },
  { id: 'b', code: 'DEV-0001', title: 'Alpha', points: null },
  { id: 'c', code: 'DEV-0003', title: 'Gamma', points: 1 },
];

// Stubs window.matchMedia so the phone query matches or not.
function stubMedia(matches) {
  window.matchMedia = () => ({ matches, addEventListener() {}, removeEventListener() {} });
}

// Mounts the table with the props, listeners and slots into the host, and returns its root and exposed methods.
function mount(props = {}, slots, listeners = {}) {
  let exposed;
  app = createApp({
    render: () => h(DataTable, { headers, items, ref: (r) => (exposed = r), ...props, ...listeners }, slots),
  });
  app.mount(host);
  return { el: host.firstElementChild, table: () => exposed };
}

const bodyRows = (el) => [...el.querySelectorAll('tbody tr')];
const codes = (el) => bodyRows(el).map((tr) => tr.querySelector('td').textContent);
const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

afterEach(() => {
  app?.unmount();
  stubMedia(false);
});
stubMedia(false);

describe('DataTable', () => {
  it('renders a column heading per header with scope col', () => {
    const { el } = mount({ caption: 'Tickets' });
    const ths = [...el.querySelectorAll('thead th')];
    expect(ths.map((th) => th.textContent.trim())).toEqual(['Code', 'Title', 'Points']);
    expect(ths.every((th) => th.getAttribute('scope') === 'col')).toBe(true);
    expect(el.querySelector('caption').textContent).toBe('Tickets');
  });

  it('marks the sorted heading with aria-sort and the arrow', () => {
    const { el } = mount({ sortBy: [{ key: 'title', order: 'desc' }] });
    const ths = [...el.querySelectorAll('thead th')];
    expect(ths[1].getAttribute('aria-sort')).toBe('descending');
    expect(ths[0].hasAttribute('aria-sort')).toBe(false);
    expect(ths[1].querySelector('svg path').getAttribute('d')).toBe('M12 5v14');
    expect(ths[0].querySelector('svg path').getAttribute('d')).toBe('m21 16-4 4-4-4');
    mount({ sortBy: [{ key: 'title', order: 'asc' }] });
    expect(host.firstElementChild.querySelectorAll('thead th')[1].getAttribute('aria-sort')).toBe('ascending');
  });

  it('emits the next sort when a heading is pressed', () => {
    const calls = [];
    const onSort = (v) => calls.push(v);
    const press = (props) => {
      const { el } = mount({ ...props, 'onUpdate:sortBy': onSort });
      el.querySelectorAll('thead button')[1].click();
      app.unmount();
    };
    press({});
    press({ sortBy: [{ key: 'title', order: 'asc' }] });
    press({ sortBy: [{ key: 'title', order: 'desc' }] });
    press({ sortBy: [{ key: 'title', order: 'desc' }], mustSort: true });
    expect(calls).toEqual([
      [{ key: 'title', order: 'asc' }],
      [{ key: 'title', order: 'desc' }],
      [],
      [{ key: 'title', order: 'asc' }],
    ]);
  });

  it('draws a heading with sortable false as text', () => {
    const { el } = mount({ headers: [{ key: 'code', title: 'Code', sortable: false }, headers[1]] });
    const th = el.querySelector('thead th');
    expect(th.querySelector('button')).toBeNull();
    expect(th.querySelector('svg')).toBeNull();
    expect(th.textContent.trim()).toBe('Code');
  });

  it('orders the rows by the sort with empty values last', () => {
    const { el } = mount({ sortBy: [{ key: 'points', order: 'asc' }] });
    expect(codes(el)).toEqual(['DEV-0003', 'DEV-0002', 'DEV-0001']);
    app.unmount();
    const desc = mount({ sortBy: [{ key: 'points', order: 'desc' }] });
    expect(codes(desc.el)).toEqual(['DEV-0002', 'DEV-0003', 'DEV-0001']);
  });

  it('orders the rows with the custom comparison of the sorted key', () => {
    const customKeySort = { points: (a, b) => b - a };
    const { el } = mount({ sortBy: [{ key: 'points', order: 'asc' }], customKeySort });
    expect(codes(el)).toEqual(['DEV-0002', 'DEV-0003', 'DEV-0001']);
  });

  it('passes aria attributes to the table and the class to the root', () => {
    const { el } = mount({ 'aria-label': 'Every ticket', class: 'mine' });
    expect(el.classList.contains('mine')).toBe(true);
    expect(el.hasAttribute('aria-label')).toBe(false);
    expect(el.querySelector('table').getAttribute('aria-label')).toBe('Every ticket');
  });

  it('fills a cell from its item slot', () => {
    const { el } = mount(
      {},
      { 'item.title': ({ item, index, isStacked }) => h('b', `${item.title}-${index}-${isStacked}`) },
    );
    expect(el.querySelector('tbody tr td:nth-child(2) b').textContent).toBe('Beta-0-false');
  });

  it('emits click:row on a press and on Enter', () => {
    const calls = [];
    const { el } = mount({}, undefined, { 'onClick:row': (e, row) => calls.push([e.type, row.item.id, row.index]) });
    const rows = bodyRows(el);
    rows[1].click();
    expect(key(rows[2], 'Enter')).toBe(false);
    expect(calls).toEqual([
      ['click', 'b', 1],
      ['keydown', 'c', 2],
    ]);
  });

  it('moves focus with Up, Down, Home and End', async () => {
    const { el } = mount();
    const rows = bodyRows(el);
    rows[0].focus();
    key(rows[0], 'ArrowDown');
    expect(document.activeElement).toBe(rows[1]);
    key(rows[1], 'End');
    expect(document.activeElement).toBe(rows[2]);
    key(rows[2], 'ArrowDown');
    expect(document.activeElement).toBe(rows[2]);
    key(rows[2], 'ArrowUp');
    expect(document.activeElement).toBe(rows[1]);
    key(rows[1], 'Home');
    expect(document.activeElement).toBe(rows[0]);
    key(rows[0], 'ArrowUp');
    expect(document.activeElement).toBe(rows[0]);
  });

  it('keeps one row in the Tab order', async () => {
    const { el } = mount();
    const tabs = () => bodyRows(el).map((tr) => tr.getAttribute('tabindex'));
    expect(tabs()).toEqual(['0', '-1', '-1']);
    key(bodyRows(el)[0], 'ArrowDown');
    await nextTick();
    expect(tabs()).toEqual(['-1', '0', '-1']);
  });

  it('keeps focus on the same index when the focused item leaves', async () => {
    const state = reactive({ items: [...items] });
    const { el } = mount({
      get items() {
        return state.items;
      },
    });
    bodyRows(el)[1].focus();
    key(bodyRows(el)[1], 'ArrowUp');
    key(bodyRows(el)[0], 'ArrowDown');
    expect(document.activeElement).toBe(bodyRows(el)[1]);
    state.items = [items[0], items[2]];
    await nextTick();
    await nextTick();
    expect(bodyRows(el).map((tr) => tr.getAttribute('tabindex'))).toEqual(['-1', '0']);
    expect(document.activeElement).toBe(bodyRows(el)[1]);
    state.items = [items[0]];
    await nextTick();
    await nextTick();
    expect(bodyRows(el).map((tr) => tr.getAttribute('tabindex'))).toEqual(['0']);
    expect(document.activeElement).toBe(bodyRows(el)[0]);
  });

  it('focuses the row focusRow names', async () => {
    const { el, table } = mount();
    table().focusRow('c');
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(bodyRows(el)[2]);
    expect(bodyRows(el)[2].getAttribute('tabindex')).toBe('0');
  });

  it('focuses the first shown row when focusRow names a value no row has', async () => {
    const { el, table } = mount({ sortBy: [{ key: 'points', order: 'asc' }] });
    expect(codes(el)).toEqual(['DEV-0003', 'DEV-0002', 'DEV-0001']);
    table().focusRow('gone');
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(bodyRows(el)[0]);
    expect(bodyRows(el)[0].getAttribute('tabindex')).toBe('0');
  });

  it('shows the no-data slot when there are no items', () => {
    const { el } = mount({ items: [] }, { 'no-data': () => h('i', 'Nothing here') });
    expect(bodyRows(el)).toHaveLength(1);
    expect(el.querySelector('tbody td').getAttribute('colspan')).toBe('3');
    expect(el.querySelector('tbody td i').textContent).toBe('Nothing here');
    app.unmount();
    expect(mount({ items: [], noDataText: 'No tickets' }).el.querySelector('tbody td').textContent.trim()).toBe(
      'No tickets',
    );
  });

  it('shows the loading slot while loading', () => {
    const { el } = mount({ loading: true }, { loading: () => h('i', 'Loading') });
    expect(bodyRows(el)).toHaveLength(1);
    expect(el.querySelector('tbody td').getAttribute('colspan')).toBe('3');
    expect(el.querySelector('tbody td i').textContent).toBe('Loading');
  });

  it('draws a skeleton bar in each shown column while loading', () => {
    const { el } = mount({ loading: true });
    expect(bodyRows(el)).toHaveLength(8);
    expect(bodyRows(el).every((tr) => tr.querySelectorAll('td .skeleton-lines-line').length === 3)).toBe(true);
    expect(el.querySelector('table').getAttribute('aria-busy')).toBe('true');
    app.unmount();
    stubMedia(true);
    const stacked = mount({ loading: true, stack: true }).el;
    expect(bodyRows(stacked)).toHaveLength(8);
    expect(bodyRows(stacked).every((tr) => tr.querySelectorAll('.skeleton-lines-line').length === 2)).toBe(true);
  });

  it("sets each heading's width and fixes the layout when a header has one", () => {
    const sized = [{ ...headers[0], width: 92 }, headers[1], { ...headers[2], width: 84 }];
    const { el } = mount({ headers: sized });
    const ths = [...el.querySelectorAll('thead th')];
    expect(ths.map((th) => th.style.width)).toEqual(['92px', '', '84px']);
    expect(el.querySelector('table').classList.contains('data-table-table-fixed')).toBe(true);
    app.unmount();
    expect(mount().el.querySelector('table').classList.contains('data-table-table-fixed')).toBe(false);
    app.unmount();
    stubMedia(true);
    expect(
      mount({ headers: sized, stack: true }).el.querySelector('table').classList.contains('data-table-table-fixed'),
    ).toBe(false);
  });

  it('marks the cell of a stackEnd header', () => {
    const { el } = mount({ headers: [headers[0], { ...headers[1], stackEnd: true }, headers[2]] });
    const cells = bodyRows(el)[0].querySelectorAll('td');
    expect([...cells].map((td) => td.classList.contains('data-table-cell-stack-end'))).toEqual([false, true, false]);
  });

  it('stacks with roles and leaves out stackHidden cells', () => {
    stubMedia(true);
    const { el } = mount({ stack: true }, { 'item.code': ({ isStacked }) => h('b', String(isStacked)) });
    expect(el.classList.contains('data-table-stacked')).toBe(true);
    expect(el.querySelector('table').getAttribute('role')).toBe('table');
    expect(el.querySelector('thead').getAttribute('role')).toBe('rowgroup');
    expect(el.querySelector('tbody').getAttribute('role')).toBe('rowgroup');
    expect([...el.querySelectorAll('tr')].every((tr) => tr.getAttribute('role') === 'row')).toBe(true);
    expect([...el.querySelectorAll('th')].every((th) => th.getAttribute('role') === 'columnheader')).toBe(true);
    expect([...el.querySelectorAll('td')].every((td) => td.getAttribute('role') === 'cell')).toBe(true);
    expect(bodyRows(el)[0].querySelectorAll('td')).toHaveLength(2);
    expect(bodyRows(el)[0].querySelector('b').textContent).toBe('true');
  });

  it('draws one heading for each drawn cell while stacked, so assistive technology pairs them', () => {
    stubMedia(true);
    const { el } = mount({ stack: true });
    const ths = [...el.querySelectorAll('thead th')];
    expect(ths.map((th) => th.textContent.trim())).toEqual(['Code', 'Title']);
    expect(bodyRows(el)[0].querySelectorAll('td')).toHaveLength(ths.length);
  });

  it('keeps every heading button out of the Tab order while stacked', () => {
    stubMedia(true);
    const stacked = mount({ stack: true }).el;
    const buttons = [...stacked.querySelectorAll('thead button')];
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((b) => b.getAttribute('tabindex') === '-1')).toBe(true);
    app.unmount();
    stubMedia(false);
    const wide = mount({ stack: true }).el;
    expect([...wide.querySelectorAll('thead button')].some((b) => b.getAttribute('tabindex') === '-1')).toBe(false);
  });

  it('draws no stacked roles above the phone width', () => {
    const { el } = mount({ stack: true });
    expect(el.classList.contains('data-table-stacked')).toBe(false);
    expect(el.querySelector('tr').hasAttribute('role')).toBe(false);
    expect(bodyRows(el)[0].querySelectorAll('td')).toHaveLength(3);
  });

  describe('pages', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({
      id: `r${i + 1}`,
      code: `R-${String(i + 1).padStart(2, '0')}`,
      title: 't',
      points: i,
    }));
    const footer = (el) => el.querySelector('.data-table-footer');

    it('draws the footer under the rows', () => {
      const { el } = mount({ items: many, page: 2 });
      expect(bodyRows(el)).toHaveLength(10);
      expect(codes(el)[0]).toBe('R-11');
      expect(footer(el)).not.toBeNull();
      expect(footer(el).previousElementSibling.tagName).toBe('TABLE');
    });

    it('draws no footer while loading', () => {
      expect(footer(mount({ items: many, loading: true }).el)).toBeNull();
    });

    it('draws no footer with no rows', () => {
      expect(footer(mount({ items: [] }).el)).toBeNull();
    });

    it('emits update:page from the footer', () => {
      const calls = [];
      const { el } = mount({ items: many, 'onUpdate:page': (p) => calls.push(p) });
      [...footer(el).querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Next page').click();
      expect(calls).toEqual([2]);
    });

    it('focuses the first row of the new page once the page changes', async () => {
      const state = reactive({ page: 1 });
      const { el } = mount({
        items: many,
        get page() {
          return state.page;
        },
        'onUpdate:page': () => {},
      });
      [...footer(el).querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Next page').click();
      state.page = 2;
      await nextTick();
      await nextTick();
      expect(codes(el)[0]).toBe('R-11');
      expect(document.activeElement).toBe(bodyRows(el)[0]);
      expect(bodyRows(el)[0].getAttribute('tabindex')).toBe('0');
    });
  });
});
