// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useToolbarNavigation } from '@/composables/useToolbarNavigation.js';

const settle = () => new Promise((r) => setTimeout(r));

let host;
let scope;
let nav;
let btn;

beforeEach(async () => {
  host = document.createElement('div');
  host.innerHTML = '<button>A</button><button>B</button><button disabled>C</button><button>D</button>';
  document.body.appendChild(host);
  const [a, b, c, d] = host.querySelectorAll('button');
  btn = { a, b, c, d };
  scope = effectScope();
  nav = scope.run(() => useToolbarNavigation(ref(host)));
  host.addEventListener('keydown', nav.onKeydown);
  host.addEventListener('focusin', nav.onFocusin);
  await nextTick();
});

afterEach(() => {
  scope.stop();
  host.remove();
});

const press = (el, key, init = {}) => {
  el.focus();
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
};

const tabindexes = () => [...host.querySelectorAll('button')].map((b) => b.getAttribute('tabindex'));

describe('useToolbarNavigation', () => {
  it('gives only the first button the Tab stop', () => {
    expect(tabindexes()).toEqual(['0', '-1', '-1', '-1']);
  });

  it('moves focus with Right and wraps from the last to the first', () => {
    press(btn.a, 'ArrowRight');
    expect(document.activeElement).toBe(btn.b);
    press(btn.d, 'ArrowRight');
    expect(document.activeElement).toBe(btn.a);
  });

  it('moves focus with Left and wraps from the first to the last', () => {
    press(btn.a, 'ArrowLeft');
    expect(document.activeElement).toBe(btn.d);
  });

  it('skips a disabled button', () => {
    press(btn.b, 'ArrowRight');
    expect(document.activeElement).toBe(btn.d);
  });

  it('wraps past a disabled button when it is the only one after the focused one', () => {
    btn.d.disabled = true;
    press(btn.b, 'ArrowRight');
    expect(document.activeElement).toBe(btn.a);
  });

  it('moves to the first and last enabled button with Home and End', () => {
    press(btn.b, 'End');
    expect(document.activeElement).toBe(btn.d);
    press(btn.d, 'Home');
    expect(document.activeElement).toBe(btn.a);
  });

  it.each(['shiftKey', 'ctrlKey', 'altKey', 'metaKey'])('does nothing with %s held', (modifier) => {
    press(btn.a, 'ArrowRight', { [modifier]: true });
    expect(document.activeElement).toBe(btn.a);
  });

  it('moves the Tab stop to the focused button', () => {
    btn.d.focus();
    expect(tabindexes()).toEqual(['-1', '-1', '-1', '0']);
  });

  it('moves the Tab stop on when its button becomes aria-disabled', async () => {
    btn.a.setAttribute('aria-disabled', 'true');
    await settle();
    expect(tabindexes()).toEqual(['-1', '0', '-1', '-1']);
  });

  it('gives the stop to the focused button once every button is enabled again', async () => {
    btn.d.focus();
    for (const b of [btn.a, btn.b, btn.d]) b.setAttribute('aria-disabled', 'true');
    await settle();
    expect(tabindexes()).toEqual(['-1', '-1', '-1', '-1']);
    for (const b of [btn.a, btn.b, btn.d]) b.removeAttribute('aria-disabled');
    await settle();
    expect(tabindexes()).toEqual(['-1', '-1', '-1', '0']);
  });

  it('gives the first enabled button the stop again once buttons are enabled', async () => {
    btn.a.disabled = true;
    btn.b.disabled = true;
    btn.d.disabled = true;
    await settle();
    expect(tabindexes()).toEqual(['-1', '-1', '-1', '-1']);
    btn.b.disabled = false;
    btn.c.disabled = false;
    await settle();
    expect(tabindexes()).toEqual(['-1', '0', '-1', '-1']);
  });
});
