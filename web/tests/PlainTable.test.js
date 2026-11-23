// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import PlainTable from '@/components/display/PlainTable.vue';
import TableBody from '@/components/display/TableBody.vue';
import TableCell from '@/components/display/TableCell.vue';
import TableFoot from '@/components/display/TableFoot.vue';
import TableHead from '@/components/display/TableHead.vue';
import TableRow from '@/components/display/TableRow.vue';

let app;
const host = document.createElement('div');

// Renders the component with the props and slots into the host, and returns its root element.
function mount(component, props, slots) {
  app = createApp({ render: () => h(component, props, slots) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('PlainTable', () => {
  it('renders a table with the plain-table class and its slot', () => {
    const el = mount(PlainTable, {}, { default: () => h(TableBody) });
    expect(el.tagName).toBe('TABLE');
    expect(el.className).toBe('plain-table');
    expect(el.querySelector('tbody.table-body')).not.toBeNull();
  });

  it('draws the caption when given', () => {
    const el = mount(PlainTable, { caption: 'Sprints' });
    expect(el.firstElementChild.tagName).toBe('CAPTION');
    expect(el.firstElementChild.className).toBe('plain-table-caption');
    expect(el.firstElementChild.textContent).toBe('Sprints');
  });

  it('marks a hidden caption', () => {
    expect(mount(PlainTable, { caption: 'Sprints', hideCaption: true }).querySelector('caption').className).toBe(
      'plain-table-caption plain-table-caption-hidden',
    );
    app.unmount();
    expect(mount(PlainTable, { caption: 'Sprints' }).querySelector('caption').className).toBe('plain-table-caption');
  });

  it('draws no caption by default', () => {
    expect(mount(PlainTable, {}).querySelector('caption')).toBeNull();
  });

  it.each([
    [TableHead, 'THEAD', 'table-head'],
    [TableBody, 'TBODY', 'table-body'],
    [TableFoot, 'TFOOT', 'table-foot'],
  ])('renders each part as its table element', (component, tagName, className) => {
    const el = mount(component, {});
    expect(el.tagName).toBe(tagName);
    expect(el.className).toBe(className);
  });

  it('renders a visually hidden head as a thead with the rows inside', () => {
    const el = mount(TableHead, { visuallyHidden: true }, { default: () => h(TableRow) });
    expect(el.tagName).toBe('THEAD');
    expect(el.classList.contains('visually-hidden')).toBe(true);
    expect(el.classList.contains('table-head')).toBe(true);
    expect(el.querySelector('tr')).not.toBeNull();
  });

  it('renders a row as a tr', () => {
    const el = mount(TableRow, {});
    expect(el.tagName).toBe('TR');
    expect(el.className).toBe('table-row');
  });

  it('renders a cell as a td by default', () => {
    const el = mount(TableCell, {});
    expect(el.tagName).toBe('TD');
    expect(el.className).toBe('table-cell');
    expect(el.hasAttribute('scope')).toBe(false);
  });

  it('renders a header cell as a th', () => {
    const el = mount(TableCell, { header: true });
    expect(el.tagName).toBe('TH');
    expect(el.className).toBe('table-cell');
  });

  it('leaves scope off a header cell that names none', () => {
    const el = mount(TableCell, { header: true });
    expect(el.tagName).toBe('TH');
    expect(el.hasAttribute('scope')).toBe(false);
  });

  it('puts scope on a header cell', () => {
    expect(mount(TableCell, { header: true, scope: 'col' }).getAttribute('scope')).toBe('col');
  });

  it('leaves scope off a data cell', () => {
    expect(mount(TableCell, { scope: 'col' }).hasAttribute('scope')).toBe(false);
  });

  it.each([
    [PlainTable, 'PlainTable', 'TABLE'],
    [TableRow, 'TableRow', 'TR'],
    [TableCell, 'TableCell', 'TD'],
  ])('passes aria and data attributes to the root of $1', (component, name, tagName) => {
    const el = mount(component, { 'aria-label': 'Sprints', 'data-component': 'part' });
    expect(el.tagName).toBe(tagName);
    expect(el.getAttribute('aria-label')).toBe('Sprints');
    expect(el.getAttribute('data-component')).toBe('part');
  });

  it('nests head, body and foot in a table', () => {
    const row = (header) => h(TableRow, null, { default: () => h(TableCell, { header }) });
    const el = mount(
      PlainTable,
      {},
      {
        default: () => [
          h(TableHead, null, { default: () => row(true) }),
          h(TableBody, null, { default: () => row(false) }),
          h(TableFoot, null, { default: () => row(false) }),
        ],
      },
    );
    expect(el.querySelector(':scope > thead > tr > th')).not.toBeNull();
    expect(el.querySelector(':scope > tbody > tr > td')).not.toBeNull();
    expect(el.querySelector(':scope > tfoot > tr > td')).not.toBeNull();
  });
});
