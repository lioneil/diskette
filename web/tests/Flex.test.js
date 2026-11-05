// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Flex from '@/components/containers/Flex.vue';

let app;
const host = document.createElement('div');

// Renders the flex with the props and slots into the host, and returns its root element.
function mount(props, slots) {
  app = createApp({ render: () => h(Flex, props, slots) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Flex', () => {
  it('defaults to a row of stretched, start-justified children at the default gap', () => {
    const el = mount({});
    expect(el.tagName).toBe('DIV');
    expect(el.className).toBe('flex flex-row flex-align-stretch flex-justify-start flex-gap-default');
  });

  it('renders the element named by tag and keeps its aria attributes', () => {
    const el = mount({ tag: 'nav', 'aria-label': 'Views' });
    expect(el.tagName).toBe('NAV');
    expect(el.getAttribute('aria-label')).toBe('Views');
  });

  it('names the direction', () => {
    const el = mount({ direction: 'column' });
    expect(el.classList.contains('flex-column')).toBe(true);
    expect(el.classList.contains('flex-row')).toBe(false);
  });

  it('names align, justify and gap', () => {
    const el = mount({ align: 'center', justify: 'space-between', gap: 'small' });
    expect(el.classList.contains('flex-align-center')).toBe(true);
    expect(el.classList.contains('flex-justify-space-between')).toBe(true);
    expect(el.classList.contains('flex-gap-small')).toBe(true);
  });

  it('wraps only when asked', () => {
    expect(mount({}).classList.contains('flex-wrap')).toBe(false);
    app.unmount();
    expect(mount({ wrap: true }).classList.contains('flex-wrap')).toBe(true);
  });

  it("merges the consumer's class and renders the slot", () => {
    const el = mount({ class: 'kanban-toolbar' }, { default: () => [h('span'), h('span')] });
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('kanban-toolbar')).toBe(true);
    expect(el.children).toHaveLength(2);
  });

  it('passes data attributes to the root', () => {
    expect(mount({ 'data-component': 'toolbar' }).getAttribute('data-component')).toBe('toolbar');
  });
});
