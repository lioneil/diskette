// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import ButtonGroup from '@/components/controls/ButtonGroup.vue';

let app;
const host = document.createElement('div');

// Renders the group with two buttons and the props into the host, and returns its root element.
function mount(props) {
  app = createApp({
    render: () => h(ButtonGroup, props, () => [h('button', 'One'), h('button', 'Two')]),
  });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('ButtonGroup', () => {
  it('does not wrap by default', () => {
    expect(mount({}).classList.contains('button-group-wrap')).toBe(false);
  });

  it('wraps when asked', () => {
    expect(mount({ wrap: true }).classList.contains('button-group-wrap')).toBe(true);
  });

  it('keeps the grow class with wrap', () => {
    expect(mount({ grow: true, wrap: true }).classList.contains('button-group-grow')).toBe(true);
  });
});
