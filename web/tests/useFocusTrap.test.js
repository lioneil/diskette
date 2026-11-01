// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { effectScope } from 'vue';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useOverlay } from '@/composables/useOverlay.js';

const { isAnyOpen, open, close } = useOverlay();
const byId = (id) => document.getElementById(id);

function tab(shiftKey = false) {
  const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
  document.activeElement.dispatchEvent(e);
  return e;
}

// A ticket drawer with a dialog opened over it, each with its own trap, set up in the order the board mounts them.
describe('a dialog over the ticket drawer', () => {
  let scope;

  beforeEach(() => {
    document.body.innerHTML = `
      <aside id="drawer"><button id="d1">d1</button><button id="d2">d2</button></aside>
      <div id="dialog"><button id="m1">m1</button><button id="m2">m2</button><button id="m3">m3</button></div>`;
    scope = effectScope();
    scope.run(() => {
      useFocusTrap(
        () => byId('drawer'),
        () => !isAnyOpen.value,
      );
      useFocusTrap(
        () => byId('dialog'),
        () => true,
      );
    });
    open('settings');
  });

  afterEach(() => {
    scope.stop();
    close({ restore: false });
  });

  it('leaves Tab between the dialog controls to the browser', () => {
    byId('m1').focus();
    expect(tab().defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(byId('m1'));
  });

  it('wraps Tab and Shift+Tab inside the dialog', () => {
    byId('m3').focus();
    tab();
    expect(document.activeElement).toBe(byId('m1'));
    tab(true);
    expect(document.activeElement).toBe(byId('m3'));
  });
});

// A document covering the ticket drawer: the ticket's controls are inert, so Tab cycles through the document's.
describe('a document covering the ticket', () => {
  let scope;

  beforeEach(() => {
    document.body.innerHTML = `
      <aside id="drawer">
        <div inert><button id="t1">t1</button><button id="t2">t2</button></div>
        <section><button id="c1">c1</button><button id="c2">c2</button></section>
      </aside>`;
    scope = effectScope();
    scope.run(() =>
      useFocusTrap(
        () => byId('drawer'),
        () => true,
      ),
    );
  });

  afterEach(() => scope.stop());

  it('wraps Tab and Shift+Tab inside the document, past the inert ticket', () => {
    byId('c2').focus();
    tab();
    expect(document.activeElement).toBe(byId('c1'));
    tab(true);
    expect(document.activeElement).toBe(byId('c2'));
  });
});
