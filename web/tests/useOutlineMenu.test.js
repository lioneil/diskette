// @vitest-environment happy-dom
import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOutlineMenu } from '@/composables/useOutlineMenu.js';

const outline = vi.hoisted(() => ({ value: null }));
vi.mock('@/composables/useOutline.js', () => ({ useOutline: () => outline.value }));

const heading = (text, level) => ({ text, level });

// Three groups: the ticket with a level 1, 2 and 3 heading, a spec with five headings, comments with one.
const stubOutline = () => {
  const headings = ref([
    heading('Title', 1),
    heading('Summary', 2),
    heading('Detail', 3),
    heading('Spec title', 1),
    heading('A', 2),
    heading('B', 2),
    heading('C', 2),
    heading('D', 2),
    heading('Comments', 1),
  ]);
  outline.value = {
    headings,
    groups: ref([
      { label: 'Ticket', file: 'DEV-1.md', items: [0, 1, 2] },
      { label: 'Spec', file: 'spec.md', items: [3, 4, 5, 6, 7] },
      { label: 'Comments', file: '', items: [8] },
    ]),
    active: ref(5),
    LEAST: 3,
    go: vi.fn(),
  };
};

const setup = (drawerWidth = null) => {
  const menu = { show: vi.fn(), hide: vi.fn(), open: false };
  const track = document.createElement('div');
  track.getBoundingClientRect = () => ({ left: 3, top: 71, right: 20, bottom: 200 });
  if (drawerWidth) {
    const drawer = document.createElement('div');
    drawer.dataset.drawer = 'ticket';
    drawer.getBoundingClientRect = () => ({ width: drawerWidth });
    drawer.append(track);
    document.body.append(drawer);
  } else document.body.append(track);
  const scope = effectScope();
  const result = scope.run(() => useOutlineMenu(() => null, menu, track));
  return { menu, track, scope, ...result };
};

describe('useOutlineMenu', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubOutline();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('builds a heading row per group, its headings indented by level, and separators between groups', () => {
    const { items, scope } = setup();
    expect(items.value.map((it) => it.heading || it.separator || `${it.key}:${it.indent ?? 0}`)).toEqual([
      true,
      '0:0',
      '1:1',
      '2:2',
      true,
      true,
      '3:0',
      '4:1',
      '5:1',
      '6:1',
      '7:1',
      true,
      true,
      '8:0',
    ]);
    expect(items.value[0]).toEqual({ heading: true, label: 'Ticket', detail: 'DEV-1.md' });
    expect(items.value[1].hint).toBe('Title');
    expect(items.value[4]).toEqual({ separator: true });
    expect(items.value[5]).toEqual({ heading: true, label: 'Spec', detail: 'spec.md' });
    scope.stop();
  });

  it('checks the heading in view', () => {
    const { items, scope } = setup();
    const rows = items.value.filter((it) => it.key);
    expect(rows.filter((it) => it.checked).map((it) => it.label)).toEqual(['B']);
    expect(rows.every((it) => it.role === 'menuitemradio')).toBe(true);
    scope.stop();
  });

  it('picks a heading by its index in the outline', () => {
    const { pick, scope } = setup();
    // The second group's fourth heading is row 4 in its group and 7 in the outline.
    pick('7');
    expect(outline.value.go).toHaveBeenCalledWith(7);
    scope.stop();
  });

  it('opens the menu at the rail on pointer enter and closes it after the pointer leaves the rail and the menu', () => {
    const { menu, track, onPointerenter, onPointerleave, scope } = setup();
    onPointerenter();
    expect(menu.show).toHaveBeenCalledWith(track, track, { x: 3, y: 67 });
    onPointerleave();
    vi.advanceTimersByTime(150);
    expect(menu.hide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(menu.hide).toHaveBeenCalledTimes(1);

    onPointerenter();
    onPointerleave();
    const panel = document.createElement('div');
    panel.dataset.popover = 'menu';
    document.body.append(panel);
    panel.dispatchEvent(new Event('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(500);
    expect(menu.hide).toHaveBeenCalledTimes(1);
    document.body.dispatchEvent(new Event('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(250);
    expect(menu.hide).toHaveBeenCalledTimes(2);
    scope.stop();
  });

  it('releases the close timer when its scope stops', () => {
    const { menu, onPointerenter, onPointerleave, scope } = setup();
    onPointerenter();
    onPointerleave();
    scope.stop();
    vi.advanceTimersByTime(500);
    expect(menu.hide).not.toHaveBeenCalled();
  });

  it.each(['Enter', ' ', 'ArrowDown'])('opens it from %s on the focused rail', (key) => {
    const { menu, track, onKeydown, scope } = setup();
    const e = { key, preventDefault: vi.fn() };
    onKeydown(e);
    expect(menu.show).toHaveBeenCalledWith(track, track, { x: 3, y: 67 });
    expect(e.preventDefault).toHaveBeenCalled();
    const other = { key: 'a', preventDefault: vi.fn() };
    onKeydown(other);
    expect(menu.show).toHaveBeenCalledTimes(1);
    expect(other.preventDefault).not.toHaveBeenCalled();
    scope.stop();
  });

  it("caps the menu at 300 px, or at the drawer's width less 40 px when that is less", () => {
    const wide = setup(900);
    wide.onPointerenter();
    expect(wide.maxWidth.value).toBe(300);
    wide.scope.stop();
    document.body.innerHTML = '';
    const narrow = setup(280);
    narrow.onKeydown({ key: 'Enter', preventDefault: vi.fn() });
    expect(narrow.maxWidth.value).toBe(240);
    narrow.scope.stop();
  });

  it('caps the menu at 300 px when the rail is in no drawer', () => {
    const { maxWidth, onPointerenter, scope } = setup();
    onPointerenter();
    expect(maxWidth.value).toBe(300);
    scope.stop();
  });

  it('keeps a menu opened from the keyboard open when the pointer moves elsewhere', () => {
    const { menu, onPointerenter, onKeydown, scope } = setup();
    onPointerenter();
    menu.open = true;
    onKeydown({ key: 'ArrowDown', preventDefault: vi.fn() });
    document.body.dispatchEvent(new Event('pointerover', { bubbles: true }));
    vi.advanceTimersByTime(500);
    expect(menu.hide).not.toHaveBeenCalled();
    scope.stop();
  });
});
