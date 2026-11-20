// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KeyCombo from '@/components/display/KeyCombo.vue';

const platform = vi.hoisted(() => ({ isMac: true }));

vi.mock('@/composables/usePlatform.js', () => ({ usePlatform: () => platform }));

let app;

/**
 * Mounts a KeyCombo with the given keys into a fresh element.
 *
 * @param {string[]} keys - The tokens to draw.
 * @returns {HTMLElement} The element the component mounted in.
 */
const mount = (keys) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  app = createApp({ render: () => h(KeyCombo, { keys }) });
  app.mount(host);

  return host;
};

/**
 * Lists the text of the keycaps in a mounted combo.
 *
 * @param {HTMLElement} el - The mounted element.
 * @returns {string[]} The keycap texts in order.
 */
const keycaps = (el) => [...el.querySelectorAll('.kbd')].map((k) => k.textContent);

/**
 * Lists the text of the connector words in a mounted combo.
 *
 * @param {HTMLElement} el - The mounted element.
 * @returns {string[]} The connector texts in order.
 */
const words = (el) => [...el.querySelectorAll('.key-combo-word')].map((w) => w.textContent);

afterEach(() => {
  app?.unmount();
  platform.isMac = true;
});

/**
 * Lists the text of every child of the combo's root, keycaps and words together.
 *
 * @param {HTMLElement} el - The mounted element.
 * @returns {string[]} The child texts in order.
 */
const parts = (el) => [...el.firstElementChild.children].map((c) => c.textContent);

describe.each([
  ['a Mac', true, ['⌘', 'P']],
  ['another platform', false, ['Ctrl', 'P']],
])('on %s', (_name, isMac, expected) => {
  it('renders mod in either case as the platform key', () => {
    platform.isMac = isMac;

    expect(keycaps(mount(['Mod', 'P']))).toEqual(expected);
    app.unmount();
    expect(keycaps(mount(['mod', 'P']))).toEqual(expected);
  });
});

describe('tokens', () => {
  it('renders then and to as words between keycaps', () => {
    const thenEl = mount(['G', 'then', 'B']);
    expect(parts(thenEl)).toEqual(['G', 'then', 'B']);
    app.unmount();

    const toEl = mount(['1', 'to', '9']);
    expect(parts(toEl)).toEqual(['1', 'to', '9']);
  });

  it('draws or as a word between keycaps', () => {
    const el = mount(['Menu', 'or', 'Shift', 'F10']);
    expect(keycaps(el)).toEqual(['Menu', 'Shift', 'F10']);
    expect(words(el)).toEqual(['or']);
  });

  it('keeps any other token verbatim and in order', () => {
    expect(keycaps(mount(['Shift', 'Esc', 'Enter']))).toEqual(['Shift', 'Esc', 'Enter']);
  });

  it('renders nothing inside for an empty list', () => {
    const el = mount([]);

    expect(keycaps(el)).toEqual([]);
    expect(words(el)).toEqual([]);
  });
});
