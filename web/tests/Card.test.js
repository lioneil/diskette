// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
import CardFooter from '@/components/containers/CardFooter.vue';
import CardHeader from '@/components/containers/CardHeader.vue';

let app;
const host = document.createElement('div');

// Renders the component with the props and slots into the host, and returns the host.
function mount(component, props, slots) {
  app = createApp({ render: () => h(component, props, slots) });
  app.mount(host);
  return host;
}

afterEach(() => app?.unmount());

describe('Card', () => {
  it('draws a bordered sheet with the card radius', () => {
    const el = mount(Card).firstElementChild;
    expect(el.tagName).toBe('DIV');
    for (const name of ['sheet', 'sheet-bg-color-surface', 'sheet-border', 'sheet-rounded-default']) {
      expect(el.classList.contains(name)).toBe(true);
    }
  });

  it('passes its surface props to the sheet', () => {
    const el = mount(Card, { tag: 'aside', bgColor: 'surface-2', border: false, rounded: 'none' }).firstElementChild;
    expect(el.tagName).toBe('ASIDE');
    expect(el.classList.contains('sheet-bg-color-surface-2')).toBe(true);
    expect(el.classList.contains('sheet-border')).toBe(false);
    expect([...el.classList].some((name) => name.startsWith('sheet-rounded-'))).toBe(false);
    app.unmount();
    expect(mount(Card, { border: 'b' }).firstElementChild.classList.contains('sheet-border-bottom')).toBe(true);
  });

  it("gives its attributes to the sheet's element", () => {
    const el = mount(Card, { 'aria-label': 'Theme', 'data-group': 'a', class: 'mine' }).firstElementChild;
    expect(el.getAttribute('aria-label')).toBe('Theme');
    expect(el.getAttribute('data-group')).toBe('a');
    expect(el.classList.contains('mine')).toBe(true);
  });

  const namedSpan = { default: ({ titleId }) => h('span', { 'data-titled-by': titleId }) };

  it('draws its title in a header the slot can name', () => {
    const el = mount(Card, { title: 'Theme' }, namedSpan);
    const header = el.querySelector('.card-header');
    expect(header).not.toBeNull();
    expect(header.querySelector('.card-header-title').textContent).toBe('Theme');
    expect(header.id).not.toBe('');
    expect(el.querySelector('span').getAttribute('data-titled-by')).toBe(header.id);
  });

  it('draws no header without a title', () => {
    const el = mount(Card, {}, namedSpan);
    expect(el.querySelector('.card-header')).toBeNull();
    expect(el.querySelector('span').hasAttribute('data-titled-by')).toBe(false);
  });
});

describe('CardHeader', () => {
  it('draws the title before the slot', () => {
    const el = mount(CardHeader, { title: 'Theme' }, { default: () => h('span', 'x') });
    const header = el.querySelector('.card-header');
    expect(header.firstElementChild.matches('strong.card-header-title')).toBe(true);
    expect(header.firstElementChild.textContent).toBe('Theme');
    expect(header.lastElementChild.tagName).toBe('SPAN');
    app.unmount();
    expect(mount(CardHeader).querySelector('.card-header-title')).toBeNull();
  });

  it('lines its header up on the center with a small gap, unless the card says otherwise', () => {
    const header = mount(CardHeader).querySelector('.card-header');
    for (const name of ['flex-align-center', 'flex-row', 'flex-gap-small']) {
      expect(header.classList.contains(name)).toBe(true);
    }
    app.unmount();
    const custom = mount(CardHeader, { align: 'start', direction: 'column', gap: 'default' }).querySelector(
      '.card-header',
    );
    for (const name of ['flex-align-start', 'flex-column', 'flex-gap-default']) {
      expect(custom.classList.contains(name)).toBe(true);
    }
    for (const name of ['flex-align-center', 'flex-row', 'flex-gap-small']) {
      expect(custom.classList.contains(name)).toBe(false);
    }
  });
});

describe('CardBody', () => {
  it('renders the body in the element it is given', () => {
    const el = mount(CardBody, { tag: 'form' }, { default: () => h('span', 'x') });
    expect(el.querySelector('form.card-body > span')).not.toBeNull();
  });
});

describe('CardFooter', () => {
  it("ends the footer's items at the end", () => {
    const footer = mount(CardFooter).querySelector('.card-footer');
    expect(footer.classList.contains('flex-justify-end')).toBe(true);
    app.unmount();
    const custom = mount(CardFooter, { direction: 'column', gap: 'x-small' }).querySelector('.card-footer');
    expect(custom.classList.contains('flex-column')).toBe(true);
    expect(custom.classList.contains('flex-gap-x-small')).toBe(true);
  });
});
