// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SelectionBar from '@/components/containers/SelectionBar.vue';
import Divider from '@/components/display/Divider.vue';

let app;
const host = document.body.appendChild(document.createElement('div'));

// Mounts the bar with the state and slot into the host, and returns the state to change it.
function mount(state, slot) {
  const props = reactive({ active: true, text: '3 selected', 'aria-label': 'Selected tickets', ...state });
  app = createApp({ render: () => h(SelectionBar, props, { default: slot ?? (() => null) }) });
  app.mount(host);
  return props;
}

const tray = () => document.body.querySelector('[role="toolbar"]');
const buttons = () => [...document.body.querySelectorAll('[role="toolbar"] button')];
const twoButtons = () => [h('button', 'One'), h('button', 'Two')];

afterEach(() => app?.unmount());

describe('SelectionBar', () => {
  it('draws no toolbar while inactive', () => {
    mount({ active: false });
    expect(tray()).toBeNull();
  });

  it('removes the toolbar once active turns false and the leave transition ends', async () => {
    const state = mount();
    expect(tray()).not.toBeNull();
    state.active = false;
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(tray()).toBeNull();
  });

  it('names the toolbar with aria-label, and teleports it to the body', () => {
    mount();
    expect(tray().getAttribute('aria-label')).toBe('Selected tickets');
    expect(host.querySelector('[role="toolbar"]')).toBeNull();
  });

  it('draws the count as plain text with no live region, and updates it', async () => {
    const state = mount();
    expect(tray().textContent).toContain('3 selected');
    expect(document.body.querySelector('[aria-live]')).toBeNull();
    state.text = '5 selected';
    await nextTick();
    expect(tray().textContent).toContain('5 selected');
  });

  it('makes two slotted buttons one Tab stop', async () => {
    mount({}, twoButtons);
    await nextTick();
    expect(buttons().map((b) => b.getAttribute('tabindex'))).toEqual(['0', '-1']);
  });

  it('moves focus to the next button on ArrowRight', async () => {
    mount({}, twoButtons);
    await nextTick();
    const [first, second] = buttons();
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(second);
  });

  it('draws a vertical divider from its slot', () => {
    mount({}, () => h(Divider, { vertical: true }));
    expect(document.body.querySelector('[role="toolbar"] hr[aria-orientation="vertical"]')).not.toBeNull();
  });
});
