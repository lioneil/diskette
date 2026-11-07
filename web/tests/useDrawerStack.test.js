// @vitest-environment happy-dom
import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDrawerStack } from '@/composables/useDrawerStack.js';

const KEYS = {
  ticket: 'diskette.drawer.width',
  document: 'diskette.drawer.document',
  margin: 'diskette.drawer.margin',
};

let scopes = [];
let reduce = false;

// Runs the stack inside a scope, as the ticket drawer's setup would. code and open are refs the test changes.
function make({ code = 'DEV-0010', open = false } = {}) {
  const scope = effectScope();
  scopes.push(scope);
  const state = { code: ref(code), open: ref(open) };
  return { state, ...scope.run(() => useDrawerStack(state)) };
}

// The three widths in stack order: ticket, document, margin.
const widths = (s) => [s.ticket.width.value, s.document.width.value, s.margin.width.value];

// Resizes the window as the browser would.
function resize(width) {
  window.innerWidth = width;
  window.dispatchEvent(new Event('resize'));
}

// A pointer event as a handle's listeners receive it.
const pointer = (clientX, button = 0) => ({
  button,
  clientX,
  pointerId: 1,
  preventDefault() {},
  currentTarget: { setPointerCapture() {} },
});

// A key event as a handle's keydown listener receives it.
const key = (name, shiftKey = false) => ({ key: name, shiftKey, preventDefault: vi.fn() });

describe('the drawer stack', () => {
  beforeEach(() => {
    localStorage.clear();
    window.innerWidth = 1440;
    reduce = false;
    window.matchMedia = (query) => ({
      matches: reduce && query.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    });
  });

  afterEach(() => {
    scopes.forEach((scope) => scope.stop());
    scopes = [];
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts at 480, 680 and no margin with nothing stored', () => {
    expect(widths(make({ open: true }))).toEqual([480, 680, 0]);
  });

  it('restores the widths stored under their three keys', () => {
    localStorage.setItem(KEYS.ticket, '500');
    localStorage.setItem(KEYS.document, '600');
    localStorage.setItem(KEYS.margin, '100');
    expect(widths(make({ open: true }))).toEqual([500, 600, 100]);
  });

  it('falls back to the initial widths when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 680, 0]);
    expect(() => s.document.setWidth(500, true)).not.toThrow();
    expect(s.document.width.value).toBe(500);
  });

  it('lays out the ticket drawer and the margin alone while no document is open', () => {
    localStorage.setItem(KEYS.margin, '200');
    const s = make();
    expect(widths(s)).toEqual([480, 0, 200]);
    expect(s.beside.value).toBe(false);
    expect(s.cover.value).toBe(false);
    expect(s.ticket.max.value).toBe(1080);
    expect(s.margin.max.value).toBe(800);
  });

  it('gives way with the margin first, and brings it back when the document closes', () => {
    localStorage.setItem(KEYS.margin, '200');
    const s = make();
    s.state.open.value = true;
    expect(widths(s)).toEqual([480, 680, 120]);
    expect(s.beside.value).toBe(true);
    s.state.open.value = false;
    expect(widths(s)).toEqual([480, 0, 200]);
  });

  it('narrows the document drawer to its minimum next, then the ticket drawer', () => {
    localStorage.setItem(KEYS.margin, '200');
    window.innerWidth = 1100;
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 460, 0]);
    resize(960);
    expect(widths(s)).toEqual([380, 420, 0]);
    expect(s.beside.value).toBe(true);
  });

  it('covers the ticket drawer below 940 px and on a phone', () => {
    window.innerWidth = 939;
    const s = make({ open: true });
    expect(s.cover.value).toBe(true);
    expect(s.beside.value).toBe(false);
    expect(widths(s)).toEqual([480, 0, 0]);
    resize(390);
    expect(s.cover.value).toBe(true);
  });

  it('never lets a drag or a key squeeze the neighboring panel', () => {
    localStorage.setItem(KEYS.margin, '120');
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 680, 120]);
    s.ticket.setWidth(600);
    s.document.setWidth(900);
    s.margin.setWidth(400);
    s.document.onResizeKey(key('ArrowLeft'));
    expect(widths(s)).toEqual([480, 680, 120]);
  });

  it('steps the document drawer with the keys and saves it under its own key', () => {
    const s = make({ open: true });
    s.document.onResizeKey(key('ArrowLeft'));
    expect(s.document.width.value).toBe(704);
    expect(localStorage.getItem(KEYS.document)).toBe('704');
    s.document.onResizeKey(key('ArrowRight', true));
    expect(s.document.width.value).toBe(608);
    s.document.onResizeKey(key('Home'));
    expect(s.document.width.value).toBe(420);
    s.document.onResizeKey(key('End'));
    expect(s.document.width.value).toBe(800);
    expect(localStorage.getItem(KEYS.ticket)).toBeNull();
  });

  it('leaves other keys alone', () => {
    const event = key('a');
    make({ open: true }).document.onResizeKey(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('sets a width from where the drag began and saves it on pointer up', () => {
    const s = make();
    s.ticket.onDown(pointer(1000));
    expect(s.ticket.isDragging.value).toBe(true);
    expect(document.body.classList.contains('drawer-resizing')).toBe(true);
    s.ticket.onMove(pointer(940));
    expect(s.ticket.width.value).toBe(540);
    expect(localStorage.getItem(KEYS.ticket)).toBeNull();
    s.ticket.onUp();
    expect(s.ticket.isDragging.value).toBe(false);
    expect(localStorage.getItem(KEYS.ticket)).toBe('540');
  });

  it('ignores a drag that does not start with the primary button', () => {
    const s = make();
    s.ticket.onDown(pointer(1000, 2));
    expect(s.ticket.isDragging.value).toBe(false);
  });

  it('resets a width to its initial value', () => {
    const s = make({ open: true });
    s.document.setWidth(500, true);
    s.document.reset();
    expect(s.document.width.value).toBe(680);
    expect(localStorage.getItem(KEYS.document)).toBe('680');
  });

  it('lets a reset widen the document drawer back while the margin gives way again', () => {
    localStorage.setItem(KEYS.margin, '200');
    const s = make({ open: true });
    expect(widths(s)).toEqual([480, 680, 120]);
    s.document.onResizeKey(key('ArrowRight'));
    expect(widths(s)).toEqual([480, 656, 144]);
    expect(localStorage.getItem(KEYS.document)).toBe('656');
    s.document.reset();
    expect(widths(s)).toEqual([480, 680, 120]);
    expect(localStorage.getItem(KEYS.document)).toBe('680');
    s.document.onResizeKey(key('ArrowLeft'));
    expect(widths(s)).toEqual([480, 680, 120]);
  });

  it('keeps the margin when a drag or a key step lands exactly on the initial width', () => {
    localStorage.setItem(KEYS.margin, '200');
    const s = make({ open: true });
    s.document.onResizeKey(key('ArrowRight'));
    expect(widths(s)).toEqual([480, 656, 144]);
    s.document.setWidth(680);
    expect(widths(s)).toEqual([480, 656, 144]);
    s.document.setWidth(680, true);
    expect(widths(s)).toEqual([480, 656, 144]);
    s.document.onResizeKey(key('ArrowLeft'));
    expect(widths(s)).toEqual([480, 656, 144]);
  });

  it('writes the three widths as custom properties', () => {
    localStorage.setItem(KEYS.margin, '200');
    expect(make({ open: true }).style.value).toEqual({
      '--ticket-drawer-width': '480px',
      '--document-drawer-width': '680px',
      '--drawer-margin': '120px',
    });
  });

  it('glides the widths when a document opens or closes on the ticket on screen', async () => {
    vi.useFakeTimers();
    const s = make();
    s.state.open.value = true;
    await nextTick();
    expect(s.isAnimating.value).toBe(true);
    expect(s.moving.value).toEqual({ duration: 280, easing: 'var(--ease-out)' });
    expect(s.style.value['--drawer-stack-duration']).toBe('280ms');
    expect(s.style.value['--drawer-stack-easing']).toBe('var(--ease-out)');
    vi.advanceTimersByTime(320);
    expect(s.moving.value).toBeNull();
    s.state.open.value = false;
    await nextTick();
    expect(s.moving.value).toEqual({ duration: 180, easing: 'var(--ease)' });
  });

  it('tells the document panel it is moving while the widths glide', async () => {
    vi.useFakeTimers();
    const s = make();
    expect(s.document.moving.value).toBe(false);
    s.state.open.value = true;
    await nextTick();
    expect(s.document.moving.value).toBe(true);
    vi.advanceTimersByTime(320);
    expect(s.document.moving.value).toBe(false);
  });

  it('places a document that arrives with its ticket at once', async () => {
    const s = make({ code: '' });
    s.state.code.value = 'DEV-0010';
    s.state.open.value = true;
    await nextTick();
    expect(s.isAnimating.value).toBe(false);
    expect(s.moving.value).toBeNull();
  });

  it('never animates with reduced motion', async () => {
    reduce = true;
    const s = make();
    s.state.open.value = true;
    await nextTick();
    expect(s.isAnimating.value).toBe(false);
    expect(s.moving.value).toBeNull();
  });

  it('animates a covering document without gliding the widths', async () => {
    window.innerWidth = 900;
    const s = make();
    s.state.open.value = true;
    await nextTick();
    expect(s.isAnimating.value).toBe(true);
    expect(s.moving.value).toBeNull();
  });

  it('keeps the last open document width for the drawer that is closing', async () => {
    const s = make({ open: true });
    expect(s.finalWidth.value).toBe(680);
    s.state.open.value = false;
    await nextTick();
    expect(s.document.width.value).toBe(0);
    expect(s.finalWidth.value).toBe(680);
  });

  it('stops listening to the window and clears the body class when its scope ends', () => {
    const s = make();
    s.ticket.onDown(pointer(1000));
    scopes.forEach((scope) => scope.stop());
    scopes = [];
    expect(document.body.classList.contains('drawer-resizing')).toBe(false);
    resize(700);
    expect(s.ticket.width.value).toBe(480);
  });
});
