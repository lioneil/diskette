// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketTypeMenu from '@/components/ticket/TicketTypeMenu.vue';
import { useFieldMenus } from '@/composables/useFieldMenus.js';

let app;
let menu;
const host = document.createElement('div');
document.body.appendChild(host);

const items = useFieldMenus().typeItems('bug');

// Renders the menu with the props into the host, and returns its trigger button.
function mount(props) {
  app = createApp({
    render: () => h(TicketTypeMenu, { ticketType: 'bug', ariaLabel: 'Type: Bug', ...props, ref: (el) => (menu = el) }),
  });
  app.mount(host);
  return host.querySelector('button');
}

afterEach(() => app?.unmount());

describe('TicketTypeMenu', () => {
  it('names the button and its tooltip, with the shortcut', () => {
    const button = mount({ items, shortcut: 'T' });
    expect(host.querySelector('button[aria-label="Type: Bug"]')).toBe(button);
    expect(button.getAttribute('title')).toBe('Type: Bug (T)');
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('T');
  });

  it('leaves the shortcut out of the tooltip without one', () => {
    const button = mount({ items });
    expect(button.getAttribute('title')).toBe('Type: Bug');
    expect(button.hasAttribute('aria-keyshortcuts')).toBe(false);
  });

  it('emits the picked type', async () => {
    const picked = [];
    const button = mount({ items, onPick: (value) => picked.push(value) });
    button.click();
    await nextTick();
    const task = [...document.querySelectorAll('[role="menuitemradio"]')].find(
      (el) => el.textContent.trim() === 'Task',
    );
    task.click();
    await nextTick();
    expect(picked).toEqual(['task']);
  });

  it('emits the stepped type', async () => {
    const stepped = [];
    const button = mount({ items, onStep: (value) => stepped.push(value) });
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await nextTick();
    expect(stepped).toEqual(['task']);
  });

  it('opens the menu through open', async () => {
    const button = mount({ items });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(menu.element).toBe(button);
    menu.open();
    await nextTick();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('draws a plain named glyph without items', () => {
    mount({ items: null });
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('[role="img"][aria-label="Type: Bug"]').getAttribute('title')).toBe('Type: Bug');
  });

  it('draws a plain named glyph when items is left out', () => {
    mount();
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('[role="img"][aria-label="Type: Bug"]').getAttribute('title')).toBe('Type: Bug');
  });
});
