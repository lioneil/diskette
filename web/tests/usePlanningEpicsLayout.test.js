// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';
import { usePlanningEpicsSheetState } from '@/composables/usePlanningEpicsSheetState.js';
import { usePlanningEpicsLayout } from '@/composables/usePlanningEpicsLayout.js';

let observers;
let app;
let root;
let main;
let layout;

class FakeObserver {
  constructor(callback) {
    this.callback = callback;
    this.observed = [];
    this.disconnected = false;
    observers.push(this);
  }

  observe(el) {
    this.observed.push(el);
  }

  disconnect() {
    this.disconnected = true;
  }
}

const resize = (inlineSize) => observers[0].callback([{ contentBoxSize: [{ inlineSize }] }]);

function mount() {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    setup() {
      layout = usePlanningEpicsLayout();
      return () => h('div');
    },
  });
  app.mount(root);
}

describe('the width of the Planning main area', () => {
  beforeEach(() => {
    observers = [];
    globalThis.ResizeObserver = FakeObserver;
    window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
    main = document.createElement('div');
    main.id = 'main';
    document.body.append(main);
  });

  afterEach(() => {
    app?.unmount();
    app = undefined;
    root?.remove();
    main?.remove();
    document.body.innerHTML = '';
  });

  it('is wide from 1024 px of main area', () => {
    mount();
    expect(observers[0].observed).toEqual([main]);
    resize(1024);
    expect(layout.wide.value).toBe(true);
    resize(1023.5);
    expect(layout.wide.value).toBe(false);
    resize(1024);
    expect(layout.wide.value).toBe(true);
  });

  it('closes the sheet when the area grows wide', async () => {
    const other = document.createElement('button');
    document.body.append(other);
    other.focus();
    mount();
    resize(900);
    await nextTick();
    layout.openSheet();
    expect(layout.sheetOpen.value).toBe(true);
    resize(1100);
    await nextTick();
    expect(layout.sheetOpen.value).toBe(false);
    expect(document.activeElement).toBe(other);
  });

  it('restores focus to the Epics button for Escape and the close button', async () => {
    const button = document.createElement('button');
    button.setAttribute('data-epics-button', '');
    const other = document.createElement('button');
    document.body.append(button, other);
    other.focus();
    mount();
    layout.openSheet();
    layout.closeSheet();
    await nextTick();
    expect(layout.sheetOpen.value).toBe(false);
    expect(document.activeElement).toBe(other);
    layout.openSheet();
    layout.closeSheet({ restoreFocus: true });
    await nextTick();
    expect(document.activeElement).toBe(button);
  });

  it('empties the epics query when the sheet closes', async () => {
    mount();
    const { query } = usePlanningEpics();
    layout.openSheet();
    query.value = 'abc';
    await nextTick();
    layout.onSheetClose(true);
    await nextTick();
    expect(query.value).toBe('');
  });

  it('empties the epics query when the page unmounts with the sheet open', async () => {
    mount();
    const { query } = usePlanningEpics();
    layout.openSheet();
    query.value = 'abc';
    await nextTick();
    app.unmount();
    app = undefined;
    await nextTick();
    expect(layout.sheetOpen.value).toBe(false);
    expect(query.value).toBe('');
  });

  it('writes the shared width', () => {
    mount();
    const { wide } = usePlanningEpicsSheetState();
    resize(1023);
    expect(wide.value).toBe(false);
    resize(1024);
    expect(wide.value).toBe(true);
  });

  it('stays wide with no observer or no #main', () => {
    delete globalThis.ResizeObserver;
    expect(() => mount()).not.toThrow();
    expect(layout.wide.value).toBe(true);
    app.unmount();
    app = undefined;
    root.remove();
    globalThis.ResizeObserver = FakeObserver;
    main.remove();
    expect(() => mount()).not.toThrow();
    expect(layout.wide.value).toBe(true);
  });

  it('releases the observer when the page unmounts', () => {
    mount();
    app.unmount();
    app = undefined;
    expect(observers[0].disconnected).toBe(true);
  });
});
