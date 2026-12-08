// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, ref } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useDropMenu } from '@/composables/useDropMenu.js';

// Runs useDropMenu inside a mounted component, so its cleanup runs when the app unmounts.
function setup(
  items,
  panel = ref(null),
  { role = 'menuitemradio', emit = () => {}, step, openOnArrow = false, searchable = false, pickAll = () => {} } = {},
) {
  const props = reactive({
    items,
    itemTitle: 'label',
    itemValue: 'key',
    role,
    keepOpen: false,
    name: '',
    openOnArrow,
    searchable,
  });
  const subPanel = ref(null);
  let result;
  const app = createApp({
    setup() {
      result = useDropMenu(props, emit, panel, step, subPanel, pickAll);
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return { props, menu: result, app, subPanel };
}

const plain = [
  { key: 'manual', label: 'Manual order', checked: false },
  { key: 'priority', label: 'Priority', checked: true },
];

describe('hasGlyph', () => {
  it.each([
    ['handle', { handle: 'lioneil' }],
    ['nobody', { nobody: true }],
    ['glyph', { glyph: 'tag' }],
    ['type', { type: 'bug' }],
    ['prio', { prio: 'high' }],
    ['dot', { dot: '#fff' }],
    ['icon', { icon: {} }],
  ])('is true when an item has a %s', (_name, extra) => {
    const { menu, app } = setup([...plain, { key: 'x', label: 'X', checked: false, ...extra }]);
    expect(menu.hasGlyph.value).toBe(true);
    app.unmount();
  });

  it('is false when items have only a key and a label', () => {
    const { menu, app } = setup(plain);
    expect(menu.hasGlyph.value).toBe(false);
    app.unmount();
  });

  it('follows a change of items', async () => {
    const { props, menu, app } = setup(plain);
    props.items = [{ key: 'a', label: 'A', type: 'task', checked: true }];
    await nextTick();
    expect(menu.hasGlyph.value).toBe(true);
    props.items = plain;
    await nextTick();
    expect(menu.hasGlyph.value).toBe(false);
    app.unmount();
  });
});

describe('openOnArrow', () => {
  afterEach(() => vi.restoreAllMocks());

  const key = (name, extra = {}) => {
    const trigger = { getBoundingClientRect: () => ({ top: 10, bottom: 40, left: 5, right: 100 }), focus() {} };
    return { key: name, currentTarget: trigger, preventDefault: vi.fn(), ...extra };
  };

  it('opens a radio menu on Down with openOnArrow', () => {
    const { menu } = setup(plain, ref(null), { openOnArrow: true });
    const e = key('ArrowDown');
    menu.triggerKeydown(e);
    expect(menu.isOpen.value).toBe(true);
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it('emits no step for Up, Down, Home or End with openOnArrow', () => {
    const step = vi.fn();
    const { menu } = setup(plain, ref(null), { openOnArrow: true, step });
    for (const name of ['ArrowUp', 'Home', 'End']) {
      const e = key(name);
      menu.triggerKeydown(e);
      expect(e.preventDefault).not.toHaveBeenCalled();
    }
    expect(menu.isOpen.value).toBe(false);
    menu.triggerKeydown(key('ArrowDown'));
    expect(step).not.toHaveBeenCalled();
  });

  it('still steps with the arrows when openOnArrow is off', () => {
    const step = vi.fn();
    const { menu } = setup(plain, ref(null), { step });
    menu.triggerKeydown(key('Home'));
    expect(step).toHaveBeenCalledWith('manual');
  });
});

describe('show', () => {
  // A trigger at the given top and bottom, and a stand-in panel of the given height (capped at the max height the
  // menu sets, as the browser would), in a window 844 px tall.
  async function open(top, bottom, natural) {
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true });
    const panel = ref(null);
    const { menu, app } = setup(plain, panel);
    panel.value = {
      offsetWidth: 220,
      get offsetHeight() {
        return Math.min(natural, menu.pos.value.maxHeight);
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      contains: () => false,
    };
    const trigger = { getBoundingClientRect: () => ({ top, bottom, left: 23, right: 243 }), focus() {} };
    await menu.show(trigger);
    menu.hide();
    app.unmount();
    return menu.pos.value;
  }

  it('opens below the trigger when the menu fits there', async () => {
    expect(await open(100, 130, 200)).toEqual({ top: 134, left: 23, maxHeight: 698 });
  });

  it('opens above the trigger when the menu does not fit below and there is more room above', async () => {
    expect(await open(740, 772, 72)).toEqual({ top: 664, left: 23, maxHeight: 724 });
  });

  it('shrinks a menu taller than either side to the larger side', async () => {
    expect(await open(300, 330, 900)).toEqual({ top: 334, left: 23, maxHeight: 498 });
    expect(await open(600, 630, 900)).toEqual({ top: 12, left: 23, maxHeight: 584 });
  });
});

describe('at phone width', () => {
  afterEach(() => vi.restoreAllMocks());

  it('opens as a sheet that stays open when the window resizes or scrolls', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
    const panel = ref({
      offsetWidth: 220,
      offsetHeight: 72,
      querySelectorAll: () => [],
      querySelector: () => null,
      contains: () => false,
    });
    const { menu, app } = setup(plain, panel);
    const trigger = { getBoundingClientRect: () => ({ top: 740, bottom: 772, left: 23, right: 243 }), focus() {} };
    await menu.show(trigger);
    expect(menu.isPhone.value).toBe(true);
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('scroll'));
    expect(menu.isOpen.value).toBe(true);
    menu.hide();
    app.unmount();
  });
});

describe('a panel that changes size while open', () => {
  const original = globalThis.ResizeObserver;
  const originalInnerWidth = window.innerWidth;
  let observers;

  beforeEach(() => {
    observers = [];
    globalThis.ResizeObserver = class {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    };
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
  });

  afterEach(() => {
    globalThis.ResizeObserver = original;
    Object.defineProperty(window, 'innerWidth', { value: originalInnerWidth, configurable: true });
    vi.restoreAllMocks();
  });

  // Runs the callback of the one observer the menu made.
  const fire = () => {
    expect(observers).toHaveLength(1);
    observers[0].callback();
  };

  // A panel whose width the test changes, and a trigger whose left edge the test moves.
  async function openAt({ at, phone = false } = {}) {
    if (phone) {
      vi.spyOn(window, 'matchMedia').mockReturnValue({
        matches: true,
        addEventListener() {},
        removeEventListener() {},
      });
    }
    const panel = ref({
      offsetWidth: 231,
      offsetHeight: 100,
      querySelectorAll: () => [],
      querySelector: () => null,
      contains: () => false,
    });
    const box = { left: 1169 };
    const trigger = {
      getBoundingClientRect: () => ({ top: 100, bottom: 130, left: box.left, right: box.left + 100 }),
      focus() {},
    };
    const { menu, app } = setup(plain, panel);
    await menu.show(trigger, trigger, at);
    return { menu, app, panel, box };
  }

  it('places the panel again once it grows past the window edge', async () => {
    const { menu, app, panel } = await openAt();
    expect(menu.pos.value.left).toBe(1169);
    panel.value.offsetWidth = 580;
    fire();
    expect(menu.pos.value.left).toBe(852);
    menu.hide();
    app.unmount();
  });

  it('observes the panel element', async () => {
    const { menu, app, panel } = await openAt();
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(panel.value);
    menu.hide();
    app.unmount();
  });

  it('keeps a panel where it is when it shrinks', async () => {
    const { menu, app, panel } = await openAt();
    panel.value.offsetWidth = 580;
    fire();
    expect(menu.pos.value.left).toBe(852);
    panel.value.offsetWidth = 260;
    fire();
    expect(menu.pos.value.left).toBe(852);
    panel.value.offsetWidth = 231;
    fire();
    expect(menu.pos.value.left).toBe(852);
    menu.hide();
    app.unmount();
  });

  it('keeps an 8 px margin on the left when the panel is as wide as the window', async () => {
    const { menu, app, panel } = await openAt();
    panel.value.offsetWidth = 1440;
    fire();
    expect(menu.pos.value.left).toBe(8);
    menu.hide();
    app.unmount();
  });

  it('keeps the top and the height of a menu opened upward across a resize', async () => {
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true });
    const upPanel = ref({
      offsetWidth: 231,
      offsetHeight: 72,
      querySelectorAll: () => [],
      querySelector: () => null,
      contains: () => false,
    });
    const trigger = {
      getBoundingClientRect: () => ({ top: 740, bottom: 772, left: 1169, right: 1269 }),
      focus() {},
    };
    const made = setup(plain, upPanel);
    await made.menu.show(trigger);
    const { top, maxHeight } = made.menu.pos.value;
    expect(top).toBe(664);
    upPanel.value.offsetWidth = 580;
    upPanel.value.offsetHeight = 30;
    fire();
    expect(made.menu.pos.value).toEqual({ top, left: 852, maxHeight });
    made.menu.hide();
    made.app.unmount();
  });

  it('does not follow a trigger whose box changes after the menu opened', async () => {
    const { menu, app, panel, box } = await openAt();
    box.left = 100;
    panel.value.offsetWidth = 400;
    fire();
    expect(menu.pos.value.left).toBe(1440 - 400 - 8);
    menu.hide();
    app.unmount();
  });

  it('keeps the point a menu opened at, pulled inside the window when the panel grows past the edge', async () => {
    const { menu, app, panel } = await openAt({ at: { x: 700, y: 300 } });
    panel.value.offsetWidth = 300;
    fire();
    expect(menu.pos.value.left).toBe(700);
    expect(menu.pos.value.top).toBe(304);
    panel.value.offsetWidth = 900;
    fire();
    expect(menu.pos.value.left).toBe(1440 - 900 - 8);
    expect(menu.pos.value.top).toBe(304);
    menu.hide();
    app.unmount();
  });

  it('stops observing when the menu closes', async () => {
    const { menu, app } = await openAt();
    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();
    menu.hide();
    expect(observers[0].disconnect).toHaveBeenCalled();
    app.unmount();
  });

  it('stops observing when the scope is disposed', async () => {
    const { menu, app } = await openAt();
    expect(observers).toHaveLength(1);
    app.unmount();
    expect(observers[0].disconnect).toHaveBeenCalled();
    menu.hide();
  });

  it('disconnects the old observer when an open menu is shown again', async () => {
    const { menu, app } = await openAt();
    await menu.show({ getBoundingClientRect: () => ({ top: 1, bottom: 2, left: 3, right: 4 }), focus() {} });
    expect(observers).toHaveLength(2);
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(observers[1].disconnect).not.toHaveBeenCalled();
    menu.hide();
    app.unmount();
  });

  it('creates no observer on a phone', async () => {
    const { menu, app } = await openAt({ phone: true });
    expect(observers).toHaveLength(0);
    menu.hide();
    app.unmount();
  });

  it('opens without an observer where the browser has none', async () => {
    delete globalThis.ResizeObserver;
    const { menu, app } = await openAt();
    expect(menu.isOpen.value).toBe(true);
    expect(menu.pos.value.left).toBe(1169);
    menu.hide();
    app.unmount();
  });
});

describe('pick', () => {
  it('ignores a disabled item and picks an enabled one', () => {
    const picked = vi.fn();
    const items = [
      { key: 'a', label: 'A', disabled: true },
      { key: 'b', label: 'B' },
    ];
    const { menu, app } = setup(items, ref(null), { role: 'menuitem', emit: picked });
    menu.pick(0);
    expect(picked).not.toHaveBeenCalled();
    menu.pick(1);
    expect(picked).toHaveBeenCalledWith('b');
    app.unmount();
  });
});

describe('show at a point', () => {
  it('opens at the pointer and leaves the trigger alone', async () => {
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true });
    const { menu, app } = setup(plain);
    const trigger = {
      getBoundingClientRect: () => {
        throw new Error('the trigger is not measured when a point is given');
      },
      focus() {},
    };
    await menu.show(trigger, trigger, { x: 120, y: 300 });
    expect(menu.pos.value.top).toBe(304);
    expect(menu.pos.value.left).toBe(120);
    menu.hide();
    app.unmount();
  });
});

describe('a submenu', () => {
  const items = [
    { key: 'open', label: 'Open' },
    {
      key: 'move',
      label: 'Move to sprint',
      submenu: [
        { key: 'to:a', label: 'A', role: 'menuitemradio', checked: false },
        { separator: true },
        { key: 'to:b', label: 'B', role: 'menuitemradio', checked: true },
      ],
    },
    { separator: true },
    { key: 'copy', label: 'Copy link' },
  ];

  const trigger = {
    getBoundingClientRect: () => ({ top: 100, bottom: 130, left: 40, right: 70 }),
    contains: () => false,
    focus() {},
  };

  // Stand-ins for the two rendered panels, with the buttons the template would draw. Boxes are given as numbers.
  function mountMenu({
    innerWidth = 1440,
    phone = false,
    list = items,
    labels = ['Open', 'Move to sprint', 'Copy link'],
  } = {}) {
    document.body.innerHTML = '';
    Object.defineProperty(window, 'innerWidth', { value: innerWidth, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true });
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: phone,
      addEventListener() {},
      removeEventListener() {},
    });
    const make = (labels, box) => {
      const el = document.createElement('div');
      for (const label of labels) {
        const b = document.createElement('button');
        b.className = 'drop-menu-row';
        b.setAttribute('role', 'menuitem');
        b.textContent = label;
        if (label === 'B') b.setAttribute('aria-checked', 'true');
        el.append(b);
      }
      Object.defineProperty(el, 'offsetWidth', { value: box.width });
      Object.defineProperty(el, 'offsetHeight', { value: box.height });
      el.getBoundingClientRect = () => ({ left: box.left, right: box.left + box.width, top: box.top });
      document.body.append(el);
      return el;
    };
    const main = make(labels, { left: 100, width: 220, height: 160, top: 134 });
    const sub = make(['A', 'B'], { left: 0, width: 200, height: 80, top: 0 });
    main.children[1].getBoundingClientRect = () => ({ top: 170 });
    const picked = vi.fn();
    const mounted = setup(list, ref(main), { role: 'menuitem', emit: picked });
    return { ...mounted, main, sub, picked, rows: [...main.children], subRows: [...sub.children] };
  }

  // The menu with its submenu panel attached, as the component renders it.
  async function openMenu(options) {
    const ctx = mountMenu(options);
    ctx.subPanel.value = ctx.sub;
    await ctx.menu.show(trigger);
    return ctx;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('typing a letter', () => {
    const press = (menu, key, extra = {}) => {
      const e = { key, preventDefault: vi.fn(), stopPropagation: vi.fn(), ...extra };
      menu.keydown(e);
      return e;
    };

    it('focuses the next row that starts with it, ignoring case', async () => {
      const { menu, rows, app } = await openMenu();
      press(menu, 'c');
      expect(document.activeElement).toBe(rows[2]);
      rows[2].focus();
      press(menu, 'M', { shiftKey: true });
      expect(document.activeElement).toBe(rows[1]);
      menu.hide();
      app.unmount();
    });

    it('moves to the next match and then back to the first when the same letter is typed again', async () => {
      const list = [...items, { key: 'path', label: 'Copy file path' }];
      const { menu, rows, app } = await openMenu({
        list,
        labels: ['Open', 'Move to sprint', 'Copy link', 'Copy file path'],
      });
      press(menu, 'c');
      expect(document.activeElement).toBe(rows[2]);
      press(menu, 'c');
      expect(document.activeElement).toBe(rows[3]);
      press(menu, 'c');
      expect(document.activeElement).toBe(rows[2]);
      menu.hide();
      app.unmount();
    });

    it('jumps within the submenu rows', async () => {
      const { menu, rows, subRows, app } = await openMenu();
      await menu.openSub(1);
      expect(document.activeElement).toBe(subRows[1]);
      press(menu, 'a');
      expect(document.activeElement).toBe(subRows[0]);
      press(menu, 'c');
      expect(document.activeElement).toBe(subRows[0]);
      expect(document.activeElement).not.toBe(rows[2]);
      menu.hide();
      app.unmount();
    });

    it('leaves a key with Ctrl, Alt or Meta, and Space, alone', async () => {
      const { menu, rows, app } = await openMenu();
      for (const extra of [
        { key: 'c', ctrlKey: true },
        { key: 'c', altKey: true },
        { key: 'c', metaKey: true },
        { key: ' ' },
      ]) {
        const e = press(menu, extra.key, extra);
        expect(document.activeElement).toBe(rows[0]);
        expect(e.preventDefault).not.toHaveBeenCalled();
        expect(e.stopPropagation).not.toHaveBeenCalled();
      }
      menu.hide();
      app.unmount();
    });

    it('stops the event so no document listener sees it', async () => {
      const { menu, rows, app } = await openMenu();
      const spy = vi.fn();
      document.addEventListener('keydown', spy);
      for (const key of ['c', '/']) {
        rows[0].addEventListener('keydown', menu.keydown, { once: true });
        rows[0].dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      }
      expect(spy).not.toHaveBeenCalled();
      document.removeEventListener('keydown', spy);
      menu.hide();
      app.unmount();
    });

    it('keeps focus where it is for a letter with no matching row, and still stops the event', async () => {
      const { menu, rows, app } = await openMenu();
      const e = press(menu, 'z');
      expect(document.activeElement).toBe(rows[0]);
      expect(e.preventDefault).toHaveBeenCalled();
      expect(e.stopPropagation).toHaveBeenCalled();
      menu.hide();
      app.unmount();
    });
  });

  it('opens with Right and Enter, and with a press, but not with Down', async () => {
    const { menu, rows, app } = await openMenu();
    rows[1].focus();
    menu.keydown({ key: 'ArrowDown', preventDefault() {} });
    expect(menu.sub.value).toBe(-1);
    rows[1].focus();
    menu.keydown({ key: 'ArrowRight', preventDefault() {} });
    expect(menu.sub.value).toBe(1);
    menu.closeSub(false);
    rows[1].focus();
    menu.keydown({ key: 'Enter', preventDefault() {} });
    expect(menu.sub.value).toBe(1);
    menu.closeSub(false);
    menu.pick(1);
    expect(menu.sub.value).toBe(1);
    menu.hide();
    app.unmount();
  });

  it('focuses the ticked row of the submenu when it opens', async () => {
    const { menu, subRows, app } = await openMenu();
    await menu.openSub(1);
    expect(document.activeElement).toBe(subRows[1]);
    menu.hide();
    app.unmount();
  });

  it('moves inside the submenu with the arrows and leaves the menu alone', async () => {
    const { menu, rows, subRows, app } = await openMenu();
    await menu.openSub(1);
    menu.keydown({ key: 'Home', preventDefault() {} });
    expect(document.activeElement).toBe(subRows[0]);
    menu.keydown({ key: 'ArrowUp', preventDefault() {} });
    expect(document.activeElement).toBe(subRows[1]);
    menu.keydown({ key: 'ArrowDown', preventDefault() {} });
    expect(document.activeElement).toBe(subRows[0]);
    expect(document.activeElement).not.toBe(rows[0]);
    menu.hide();
    app.unmount();
  });

  it('skips a separator with the arrows', async () => {
    const { menu, rows, app } = await openMenu();
    rows[1].focus();
    menu.keydown({ key: 'ArrowDown', preventDefault() {} });
    expect(document.activeElement).toBe(rows[2]);
    menu.hide();
    app.unmount();
  });

  it('closes the submenu with Left and with Escape, then the menu with a second Escape', async () => {
    const { menu, rows, app } = await openMenu();
    await menu.openSub(1);
    menu.keydown({ key: 'ArrowLeft', preventDefault() {} });
    await nextTick();
    expect(menu.sub.value).toBe(-1);
    expect(menu.isOpen.value).toBe(true);
    expect(document.activeElement).toBe(rows[1]);
    await menu.openSub(1);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(menu.sub.value).toBe(-1);
    expect(menu.isOpen.value).toBe(true);
    expect(document.activeElement).toBe(rows[1]);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(menu.isOpen.value).toBe(false);
    app.unmount();
  });

  it('emits the key of a picked child and closes both panels', async () => {
    const { menu, picked, app } = await openMenu();
    await menu.openSub(1);
    menu.pickSub(0);
    expect(picked).toHaveBeenCalledWith('to:a');
    expect(menu.isOpen.value).toBe(false);
    expect(menu.sub.value).toBe(-1);
    app.unmount();
  });

  it('places the panel to the right of the menu when there is room, level with its parent item', async () => {
    const { menu, app } = await openMenu();
    await menu.openSub(1);
    expect(menu.subPos.value).toEqual({ top: 164, left: 324, side: 'right' });
    menu.hide();
    app.unmount();
  });

  it('places it to the left when the right side has no room', async () => {
    const { menu, app } = await openMenu({ innerWidth: 500 });
    await menu.openSub(1);
    expect(menu.subPos.value).toEqual({ top: 164, left: 8, side: 'left' });
    menu.hide();
    app.unmount();
  });

  it('keeps a click inside the submenu from counting as outside', async () => {
    const { menu, subRows, app } = await openMenu();
    await menu.openSub(1);
    subRows[0].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(menu.isOpen.value).toBe(true);
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(menu.isOpen.value).toBe(false);
    app.unmount();
  });

  it('replaces the sheet with the submenu under a back row on a phone, and the back row restores it', async () => {
    const { menu, rows, app } = await openMenu({ phone: true });
    expect(menu.view.value).toHaveLength(4);
    await menu.openSub(1);
    expect(menu.view.value.map((it) => it.key ?? 'sep')).toEqual(['back', 'sep', 'to:a', 'sep', 'to:b']);
    expect(menu.view.value[0]).toMatchObject({ label: 'Move to sprint', role: 'menuitem' });
    menu.pick(0);
    await nextTick();
    expect(menu.view.value).toHaveLength(4);
    expect(menu.sub.value).toBe(-1);
    expect(document.activeElement).toBe(rows[1]);
    menu.hide();
    app.unmount();
  });

  it('focuses the ticked child on the phone sheet, which lists the back row first', async () => {
    const { menu, rows, app } = await openMenu({ phone: true });
    // The sheet after the swap: the back row, then the children, the first of them ticked.
    rows.forEach((row, i) => {
      row.textContent = ['Back', 'A', 'B'][i];
      row.removeAttribute('aria-checked');
    });
    rows[1].setAttribute('aria-checked', 'true');
    await menu.openSub(1);
    await nextTick();
    expect(document.activeElement).toBe(rows[1]);
    menu.hide();
    app.unmount();
  });

  it('picks a child from the phone sheet and closes the menu', async () => {
    const { menu, picked, app } = await openMenu({ phone: true });
    await menu.openSub(1);
    menu.pick(2);
    expect(picked).toHaveBeenCalledWith('to:a');
    expect(menu.isOpen.value).toBe(false);
    app.unmount();
  });

  const staying = items.map((it) => (it.key === 'move' ? { ...it, keepOpen: true } : it));

  it('keeps a submenu open after a phone pick when its item says so', async () => {
    const { menu, picked, app } = await openMenu({ phone: true, list: staying });
    await menu.openSub(1);
    menu.pick(2);
    await nextTick();
    expect(picked).toHaveBeenCalledWith('to:a');
    expect(menu.isOpen.value).toBe(true);
    expect(menu.view.value[0].back).toBe(true);
    menu.pick(4);
    expect(picked).toHaveBeenCalledWith('to:b');
    expect(menu.isOpen.value).toBe(true);
    menu.hide();
    app.unmount();
  });

  it('keeps the second panel open after a desktop pick when its item says so', async () => {
    const { menu, picked, app } = await openMenu({ list: staying });
    await menu.openSub(1);
    menu.pickSub(0);
    await nextTick();
    expect(picked).toHaveBeenCalledWith('to:a');
    expect(menu.isOpen.value).toBe(true);
    expect(menu.sub.value).toBe(1);
    menu.hide();
    app.unmount();
  });

  it('closes after a submenu pick by default', async () => {
    const desktop = await openMenu();
    await desktop.menu.openSub(1);
    desktop.menu.pickSub(0);
    expect(desktop.menu.isOpen.value).toBe(false);
    desktop.app.unmount();
    const phone = await openMenu({ phone: true });
    await phone.menu.openSub(1);
    phone.menu.pick(2);
    expect(phone.menu.isOpen.value).toBe(false);
    phone.app.unmount();
  });

  describe('on hover', () => {
    afterEach(() => vi.useRealTimers());

    it('opens a submenu after a short delay without moving focus into it', async () => {
      vi.useFakeTimers();
      const { menu, rows, app } = await openMenu();
      menu.hoverItem(1);
      vi.advanceTimersByTime(99);
      expect(menu.sub.value).toBe(-1);
      vi.advanceTimersByTime(2);
      await nextTick();
      expect(menu.sub.value).toBe(1);
      expect(document.activeElement).toBe(rows[1]);
      menu.hide();
      app.unmount();
    });

    it('moves focus to the hovered item, and Right then moves it into the submenu', async () => {
      vi.useFakeTimers();
      const { menu, rows, subRows, app } = await openMenu();
      menu.hoverItem(0);
      expect(document.activeElement).toBe(rows[0]);
      menu.hoverItem(1);
      vi.advanceTimersByTime(100);
      await nextTick();
      menu.keydown({ key: 'ArrowRight', preventDefault() {} });
      await nextTick();
      expect(document.activeElement).toBe(subRows[1]);
      menu.hide();
      app.unmount();
    });

    it('closes an open submenu after a delay when another item is hovered', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu();
      await menu.openSub(1);
      menu.hoverItem(3);
      vi.advanceTimersByTime(199);
      expect(menu.sub.value).toBe(1);
      vi.advanceTimersByTime(2);
      expect(menu.sub.value).toBe(-1);
      menu.hide();
      app.unmount();
    });

    it('keeps the submenu when its panel is reached before the close', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu();
      await menu.openSub(1);
      menu.hoverItem(3);
      vi.advanceTimersByTime(100);
      menu.hoverSub();
      vi.advanceTimersByTime(500);
      expect(menu.sub.value).toBe(1);
      menu.hide();
      app.unmount();
    });

    it('does not open a submenu whose item the pointer left before the delay', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu();
      menu.hoverItem(1);
      menu.hoverItem(3);
      vi.advanceTimersByTime(500);
      expect(menu.sub.value).toBe(-1);
      menu.hide();
      app.unmount();
    });

    it('still opens on a click, and a click after the hover opened it keeps it open', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu();
      menu.hoverItem(1);
      vi.advanceTimersByTime(100);
      await nextTick();
      menu.pick(1);
      await nextTick();
      expect(menu.sub.value).toBe(1);
      menu.hide();
      app.unmount();
    });

    it('does nothing on a phone', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu({ phone: true });
      menu.hoverItem(1);
      vi.advanceTimersByTime(500);
      expect(menu.sub.value).toBe(-1);
      menu.hide();
      app.unmount();
    });

    it('clears a pending timer when the menu closes', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu();
      menu.hoverItem(1);
      menu.hide();
      vi.advanceTimersByTime(500);
      expect(menu.sub.value).toBe(-1);
      expect(vi.getTimerCount()).toBe(0);
      app.unmount();
    });

    it('clears a pending timer on unmount', async () => {
      vi.useFakeTimers();
      const { menu, app } = await openMenu();
      menu.hoverItem(1);
      app.unmount();
      expect(vi.getTimerCount()).toBe(0);
      menu.hide();
    });
  });

  it('keeps an item without a submenu working as before', async () => {
    const { menu, picked, app } = await openMenu();
    menu.pick(0);
    expect(picked).toHaveBeenCalledWith('open');
    expect(menu.isOpen.value).toBe(false);
    app.unmount();
  });
});

describe('unmounting an open menu', () => {
  afterEach(() => vi.restoreAllMocks());

  const trigger = { getBoundingClientRect: () => ({ top: 10, bottom: 40, left: 5, right: 100 }), focus() {} };

  it('removes its window and document listeners when the component unmounts', async () => {
    const addDoc = vi.spyOn(document, 'addEventListener');
    const addWin = vi.spyOn(window, 'addEventListener');
    const { menu, app } = setup(plain);
    await menu.show(trigger);
    const added = (spy, type) => spy.mock.calls.find(([name]) => name === type)[1];
    const removeDoc = vi.spyOn(document, 'removeEventListener');
    const removeWin = vi.spyOn(window, 'removeEventListener');
    app.unmount();
    expect(removeDoc).toHaveBeenCalledWith('mousedown', added(addDoc, 'mousedown'));
    expect(removeWin).toHaveBeenCalledWith('keydown', added(addWin, 'keydown'), true);
    expect(removeWin).toHaveBeenCalledWith('resize', added(addWin, 'resize'));
    expect(removeWin).toHaveBeenCalledWith('scroll', added(addWin, 'scroll'), true);
  });

  it('ignores a resize after it unmounts', async () => {
    const { menu, app } = setup(plain);
    await menu.show(trigger);
    app.unmount();
    window.dispatchEvent(new Event('resize'));
    expect(menu.isOpen.value).toBe(true);
  });
});

describe('heading rows', () => {
  const trigger = {
    getBoundingClientRect: () => ({ top: 100, bottom: 130, left: 40, right: 70 }),
    contains: () => false,
    focus() {},
  };
  const items = [
    { heading: true, label: 'Ticket', detail: 'DEV-0001.md' },
    { key: 'a', label: 'A', role: 'menuitemradio' },
    { key: 'm', label: 'More', role: 'menuitemradio', submenu: [{ key: 'm1', label: 'M1' }] },
    { separator: true },
    { heading: true, label: 'Spec', detail: 'spec.md' },
    { key: 'c', label: 'C', role: 'menuitemradio' },
  ];

  // The panel the template would draw: a button per item, none for a heading or a separator.
  async function openMenu() {
    document.body.innerHTML = '';
    const panel = document.createElement('div');
    for (const label of ['A', 'More', 'C']) {
      const b = document.createElement('button');
      b.setAttribute('role', 'menuitemradio');
      b.textContent = label;
      panel.append(b);
    }
    document.body.append(panel);
    const picked = vi.fn();
    const mounted = setup(items, ref(panel), { emit: picked });
    await mounted.menu.show(trigger);
    return { ...mounted, picked, rows: [...panel.children] };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('skips heading rows with the arrows, Home and End', async () => {
    const { menu, rows, app } = await openMenu();
    expect(document.activeElement).toBe(rows[0]);
    menu.keydown({ key: 'ArrowDown', preventDefault() {} });
    expect(document.activeElement).toBe(rows[1]);
    menu.keydown({ key: 'End', preventDefault() {} });
    expect(document.activeElement).toBe(rows[2]);
    menu.keydown({ key: 'Home', preventDefault() {} });
    expect(document.activeElement).toBe(rows[0]);
    rows[1].focus();
    menu.keydown({ key: 'ArrowRight', preventDefault() {} });
    expect(menu.sub.value).toBe(2);
    menu.closeSub(false);
    menu.hoverItem(5);
    expect(document.activeElement).toBe(rows[2]);
    menu.hide();
    app.unmount();
  });

  it('never picks a heading row', async () => {
    const { menu, picked, app } = await openMenu();
    menu.pick(0);
    menu.pick(4);
    expect(picked).not.toHaveBeenCalled();
    menu.hoverItem(0);
    expect(document.activeElement).not.toBeNull();
    menu.pick(5);
    expect(picked).toHaveBeenCalledWith('c');
    menu.hide();
    app.unmount();
  });
});

describe('narrowing by a query', () => {
  const people = [
    { key: 'alice', label: 'Alice' },
    { key: 'bob', label: 'Bob' },
    { key: 'carol', label: 'Carol' },
  ];
  const titles = (menu) => menu.itemRows.value.map((r) => r.title);
  const find = (items, query, opts = {}) => {
    const made = setup(items, ref(null), { searchable: true, ...opts });
    made.menu.query.value = query;
    return made;
  };

  it('narrows by label, ignoring case and the spaces around the query', () => {
    const { menu } = find(people, ' AL ');
    expect(titles(menu)).toEqual(['Alice']);
  });

  it('does not narrow a menu that is not searchable', () => {
    const { menu } = find(people, ' AL ', { searchable: false });
    expect(titles(menu)).toEqual(['Alice', 'Bob', 'Carol']);
  });

  it('keeps a heading only while an item under it matches', () => {
    const items = [{ heading: true, label: 'H1' }, people[0], { heading: true, label: 'H2' }, people[1]];
    const { menu } = find(items, 'bo');
    expect(menu.view.value.map((it) => it.label)).toEqual(['H2', 'Bob']);
  });

  it('leaves no separator first, last or doubled', () => {
    const sep = { separator: true };
    const items = [people[0], sep, people[1], sep, sep, people[2], sep];
    const { menu } = find(items, 'a');
    expect(menu.view.value.map((it) => (it.separator ? '-' : it.label))).toEqual(['Alice', '-', 'Carol']);
  });

  it('keeps pinned rows under any query', () => {
    const { menu } = find([...people.slice(0, 2), { key: '', label: 'Unassigned', pinned: true }], 'zzz');
    expect(titles(menu)).toEqual(['Unassigned']);
    expect(menu.hasNoMatches.value).toBe(true);
  });

  it('does not call it no matches when only a pinned label matches', () => {
    const { menu } = find([...people, { key: '', label: 'Unassigned', pinned: true }], 'una');
    expect(menu.hasNoMatches.value).toBe(false);
  });

  it('is not no matches for an empty query or a menu with no items', () => {
    expect(find(people, '').menu.hasNoMatches.value).toBe(false);
    expect(find([], 'zzz').menu.hasNoMatches.value).toBe(false);
    expect(find(people, 'bo').menu.hasNoMatches.value).toBe(false);
  });

  it('picks the item at the narrowed index', () => {
    const onPick = vi.fn();
    const { menu } = find(people, 'bo', { emit: onPick });
    menu.pick(0);
    expect(onPick).toHaveBeenCalledWith('bob');
  });

  it('clears the query when the menu closes and when it opens', async () => {
    const trigger = { getBoundingClientRect: () => ({ top: 0, bottom: 10, left: 0, right: 10 }), focus() {} };
    const { menu } = find(people, 'bo');
    await menu.show(trigger);
    expect(menu.query.value).toBe('');
    menu.query.value = 'al';
    menu.hide();
    expect(menu.query.value).toBe('');
  });

  it('narrows again when the items change while open', async () => {
    const { props, menu } = find(people, 'a');
    expect(titles(menu)).toEqual(['Alice', 'Carol']);
    props.items = [...people, { key: 'dana', label: 'Dana' }, { key: 'zed', label: 'Zed' }];
    await nextTick();
    expect(titles(menu)).toEqual(['Alice', 'Carol', 'Dana']);
  });

  describe('announcement', () => {
    const { message } = useAnnounce();
    const open = async (items, role = 'menuitemradio') => {
      const trigger = { getBoundingClientRect: () => ({ top: 0, bottom: 10, left: 0, right: 10 }), focus() {} };
      const made = setup(items, ref(null), { searchable: true, role });
      await made.menu.show(trigger);
      return made.menu;
    };
    const type = async (menu, text, wait) => {
      menu.query.value = text;
      await vi.advanceTimersByTimeAsync(wait);
    };

    afterEach(() => vi.useRealTimers());

    it('announces the number of matches 500 ms after typing pauses', async () => {
      vi.useFakeTimers();
      message.value = '';
      const menu = await open(people);
      await type(menu, 'a', 300);
      expect(message.value).toBe('');
      await type(menu, 'al', 499);
      expect(message.value).toBe('');
      await vi.advanceTimersByTimeAsync(1);
      expect(message.value).toBe('1 match');
    });

    it('announces the same count as the Select all note, with a pinned row whose label holds the query', async () => {
      vi.useFakeTimers();
      const items = [...people, { key: '', label: 'Unassigned', pinned: true }];
      const menu = await open(items, 'menuitemcheckbox');
      await type(menu, 'a', 500);
      expect(menu.view.value[0].note).toBe('3 matches');
      expect(message.value).toBe('3 matches');
    });

    it('announces a pinned row that alone holds the query as a match', async () => {
      vi.useFakeTimers();
      const items = [...people, { key: '', label: 'Unassigned', pinned: true }];
      const menu = await open(items, 'menuitemcheckbox');
      await type(menu, 'una', 500);
      expect(menu.hasNoMatches.value).toBe(false);
      expect(message.value).toBe('1 match');
    });

    it('leaves a pinned row kept only for being pinned out of the count', async () => {
      vi.useFakeTimers();
      const items = [...people, { key: '', label: 'Unassigned', pinned: true }];
      const menu = await open(items, 'menuitemcheckbox');
      await type(menu, 'al', 500);
      expect(menu.view.value[0].note).toBe('1 match');
      expect(message.value).toBe('1 match');
    });

    it('announces no matches, a plural count and nothing for an empty query', async () => {
      vi.useFakeTimers();
      const menu = await open(people);
      await type(menu, 'zzz', 500);
      expect(message.value).toBe('No matches');
      await type(menu, 'a', 500);
      expect(message.value).toBe('2 matches');
      message.value = '';
      await type(menu, '', 1000);
      expect(message.value).toBe('');
    });
  });
});

describe('Select all', () => {
  const alice = { key: 'alice', label: 'Alice', checked: false };
  const bob = { key: 'bob', label: 'Bob', checked: false };
  const carol = { key: 'carol', label: 'Carol', checked: false };
  const nobody = { key: '', label: 'Unassigned', pinned: true, checked: false };
  const sep = { separator: true };
  const build = (items, opts = {}) => setup(items, ref(null), { role: 'menuitemcheckbox', searchable: true, ...opts });
  const labels = (menu) => menu.view.value.map((it) => (it.separator ? '---' : it.label));

  it('lists Select all, the pinned rows and a separator first', () => {
    const { menu } = build([alice, bob, sep, nobody]);
    expect(labels(menu)).toEqual(['Select all', 'Unassigned', '---', 'Alice', 'Bob']);
    expect(menu.view.value[0].bulk).toBe(true);
    expect(menu.itemRows.value[0].raw.bulk).toBe(true);
  });

  it('keeps a pinned row first in the source in place after the separator', () => {
    const { menu } = build([nobody, sep, alice, bob]);
    expect(labels(menu)).toEqual(['Select all', 'Unassigned', '---', 'Alice', 'Bob']);
  });

  it('keeps the pinned rows in place for a radio menu', () => {
    const { menu } = build([alice, bob, sep, nobody], { role: 'menuitemradio' });
    expect(labels(menu)).toEqual(['Alice', 'Bob', '---', 'Unassigned']);
  });

  it.each([
    ['a radio menu', [alice, bob], { role: 'menuitemradio' }],
    ['a menu that is not searchable', [alice, bob], { searchable: false }],
    [
      'a menu with no ticking target',
      [nobody, { ...alice, disabled: true }, { key: 's', label: 'S', submenu: [bob] }],
      {},
    ],
  ])('lists no Select all for %s', (_name, items, opts) => {
    const { menu } = build(items, opts);
    expect(menu.view.value.some((it) => it.bulk)).toBe(false);
  });

  it('ticks the targets and not a pinned or disabled row', () => {
    const onPick = vi.fn();
    const pickAll = vi.fn();
    const { menu } = build([alice, { ...bob, disabled: true }, carol, nobody], { emit: onPick, pickAll });
    menu.pick(0);
    expect(pickAll).toHaveBeenCalledTimes(1);
    expect(pickAll).toHaveBeenCalledWith(['alice', 'carol'], true);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('reads Deselect all once every target is ticked, and unticks', () => {
    const pickAll = vi.fn();
    const { menu } = build([{ ...alice, checked: true }, { ...bob, checked: true }, nobody], { pickAll });
    expect(menu.view.value[0].label).toBe('Deselect all');
    expect(menu.view.value[0].checked).toBe(true);
    menu.pick(0);
    expect(pickAll).toHaveBeenCalledWith(['alice', 'bob'], false);
  });

  it('is mixed while some targets are ticked', async () => {
    const { menu, props } = build([{ ...alice, checked: true }, bob]);
    expect(menu.view.value[0].checked).toBe('mixed');
    expect(menu.view.value[0].label).toBe('Select all');
    props.items = [alice, bob];
    await nextTick();
    expect(menu.view.value[0].checked).toBe(false);
  });

  it('never counts a ticked pinned row as a ticked target', () => {
    const { menu } = build([alice, bob, { ...nobody, checked: true }]);
    expect(menu.view.value[0].checked).toBe(false);
  });

  it('acts on the matches and counts them under a query', () => {
    const pickAll = vi.fn();
    const { menu } = build([alice, carol, bob], { pickAll });
    expect(menu.view.value[0].note).toBeUndefined();
    menu.query.value = 'a';
    expect(menu.view.value[0].note).toBe('2 matches');
    menu.pick(0);
    expect(pickAll).toHaveBeenCalledWith(['alice', 'carol'], true);
    menu.query.value = 'bo';
    expect(menu.view.value[0].note).toBe('1 match');
  });

  it('lists no Select all and keeps the pinned rows after No matches when nothing matches', () => {
    const { menu } = build([alice, bob, sep, nobody]);
    menu.query.value = 'zzz';
    expect(labels(menu)).toEqual(['Unassigned']);
    expect(menu.hasNoMatches.value).toBe(true);
  });

  it('does not let the Select all label match a query', () => {
    const { menu } = build([alice, bob]);
    menu.query.value = 'sel';
    expect(menu.hasNoMatches.value).toBe(true);
  });
});

describe('the search field keys', () => {
  const alice = { key: 'alice', label: 'Alice', checked: false };
  const bob = { key: 'bob', label: 'Bob', checked: false };
  const carol = { key: 'carol', label: 'Carol', checked: false };
  const nobody = { key: '', label: 'Unassigned', pinned: true, checked: false };
  const sep = { separator: true };

  // Opens a searchable menu over a panel that holds a field and one button per listed row, drawn from `view`.
  async function open(items, { role = 'menuitemradio', keepOpen = false, pickAll, emit = vi.fn() } = {}) {
    const el = document.createElement('div');
    document.body.append(el);
    const panel = ref(el);
    const { menu, props, app } = setup(items, panel, { role, searchable: true, emit, pickAll });
    props.keepOpen = keepOpen;
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const draw = () => {
      el.innerHTML = '<div class="drop-menu-search"><input /></div>';
      for (const it of menu.view.value) {
        if (it.separator) continue;
        const row = document.createElement('button');
        row.setAttribute('role', it.role ?? role);
        row.setAttribute('aria-checked', String(it.checked === true));
        row.textContent = it.label;
        el.append(row);
      }
    };
    draw();
    await menu.show(trigger);
    const input = el.querySelector('input');
    const rows = () => [...el.querySelectorAll('[role^="menuitem"]')];
    const press = (key, extra = {}) => {
      const e = { key, target: document.activeElement, preventDefault: vi.fn(), stopPropagation: vi.fn(), ...extra };
      menu.keydown(e);
      return e;
    };
    return { menu, props, app, input, rows, press, trigger, draw, emit };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('focuses the field when a searchable menu opens, even with a checked item', async () => {
    const { input, app } = await open([alice, { ...bob, checked: true }]);
    expect(document.activeElement).toBe(input);
    app.unmount();
  });

  it('moves focus to the first row on Down in the field', async () => {
    const radio = await open([alice, bob]);
    const e = radio.press('ArrowDown');
    expect(document.activeElement).toBe(radio.rows()[0]);
    expect(e.preventDefault).toHaveBeenCalled();
    radio.app.unmount();
    const box = await open([alice, bob], { role: 'menuitemcheckbox' });
    box.press('ArrowDown');
    expect(document.activeElement.textContent).toBe('Select all');
    box.app.unmount();
  });

  it('moves focus to the field on Up from the first row', async () => {
    const { input, rows, press, app } = await open([alice, bob, carol]);
    rows()[0].focus();
    press('ArrowUp');
    expect(document.activeElement).toBe(input);
    rows()[1].focus();
    press('ArrowUp');
    expect(document.activeElement).toBe(rows()[0]);
    app.unmount();
  });

  it('picks the first matching item on Enter in the field', async () => {
    const radio = await open([alice, bob]);
    radio.menu.query.value = 'a';
    radio.press('Enter');
    expect(radio.emit).toHaveBeenCalledWith('alice');
    expect(radio.menu.isOpen.value).toBe(false);
    expect(document.activeElement).toBe(radio.trigger);
    radio.app.unmount();
    const box = await open([alice, bob], { role: 'menuitemcheckbox', keepOpen: true });
    box.menu.query.value = 'a';
    box.press('Enter');
    await nextTick();
    expect(box.emit).toHaveBeenCalledWith('alice');
    expect(box.menu.isOpen.value).toBe(true);
    expect(document.activeElement).toBe(box.input);
    box.app.unmount();
  });

  it('picks nothing on Enter while the field is empty or holds only spaces', async () => {
    const { menu, press, emit, app } = await open([alice, bob]);
    press('Enter');
    menu.query.value = '  ';
    press('Enter');
    expect(emit).not.toHaveBeenCalled();
    expect(menu.isOpen.value).toBe(true);
    app.unmount();
  });

  it('picks nothing on Enter while an input method composes text', async () => {
    const { menu, press, emit, app } = await open([alice, bob]);
    menu.query.value = 'a';
    press('Enter', { isComposing: true });
    expect(emit).not.toHaveBeenCalled();
    press('Enter');
    expect(emit).toHaveBeenCalledWith('alice');
    app.unmount();
  });

  it('picks nothing on Enter when only a pinned row is listed', async () => {
    const { menu, press, emit, app } = await open([alice, bob, sep, nobody]);
    menu.query.value = 'zzz';
    press('Enter');
    expect(emit).not.toHaveBeenCalled();
    expect(menu.isOpen.value).toBe(true);
    app.unmount();
  });

  it('skips a disabled first match', async () => {
    const { menu, press, emit, app } = await open([
      { ...alice, disabled: true },
      { ...bob, label: 'Albert' },
    ]);
    menu.query.value = 'al';
    press('Enter');
    expect(emit).toHaveBeenCalledWith('bob');
    app.unmount();
  });

  it('lets Home, End, Left and Right reach the input', async () => {
    const { press, app } = await open([alice, bob]);
    for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
      const e = press(key);
      expect(e.preventDefault).not.toHaveBeenCalled();
    }
    app.unmount();
  });

  it('does not jump to a row when a letter is typed in the field', async () => {
    const { input, press, app } = await open([alice, bob, carol]);
    press('c');
    expect(document.activeElement).toBe(input);
    app.unmount();
  });

  it('stops a typed letter from reaching the window', async () => {
    const { press, app } = await open([alice, bob]);
    expect(press('b').stopPropagation).toHaveBeenCalled();
    app.unmount();
  });

  it('skips Select all on Enter in the field', async () => {
    const pickAll = vi.fn();
    const { menu, press, emit, app } = await open([alice, bob], { role: 'menuitemcheckbox', keepOpen: true, pickAll });
    expect(menu.view.value[0].bulk).toBe(true);
    menu.query.value = 'a';
    press('Enter');
    expect(emit).toHaveBeenCalledWith('alice');
    expect(pickAll).not.toHaveBeenCalled();
    app.unmount();
  });

  it('skips the clearing row on Enter in the field', async () => {
    const { menu, press, emit, app } = await open([nobody, sep, alice, bob]);
    menu.query.value = 'a';
    press('Enter');
    expect(emit).toHaveBeenCalledWith('alice');
    app.unmount();
  });

  it('keeps focus on a checkbox row after a pick from it', async () => {
    const { menu, rows, app } = await open([alice, bob], { role: 'menuitemcheckbox', keepOpen: true });
    // Select all is row 0, then the separator, so Bob is at index 3 of view.
    menu.pick(menu.view.value.findIndex((it) => it.key === 'bob'));
    await nextTick();
    expect(document.activeElement).toBe(rows()[2]);
    app.unmount();
  });

  it('focuses the first and last row on Home and End from a row', async () => {
    const { rows, press, app } = await open([alice, bob], { role: 'menuitemcheckbox' });
    rows()[1].focus();
    press('Home');
    expect(document.activeElement).toBe(rows()[0]);
    press('End');
    expect(document.activeElement).toBe(rows()[2]);
    app.unmount();
  });

  it('keeps focus in the field when the pointer moves over a row, and still moves it from a row', async () => {
    const { input, rows, menu, press, app } = await open([alice, bob, carol]);
    menu.hoverItem(1);
    expect(document.activeElement).toBe(input);
    press('c', { target: input });
    expect(document.activeElement).toBe(input);
    rows()[0].focus();
    menu.hoverItem(2);
    expect(document.activeElement).toBe(rows()[2]);
    app.unmount();
  });

  it.each([
    ['an empty field', ''],
    ['a field with text', 'al'],
  ])('closes on Escape from %s and puts focus back on the trigger', async (_name, text) => {
    const { menu, input, trigger, app } = await open([alice, bob]);
    menu.query.value = text;
    expect(document.activeElement).toBe(input);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(menu.isOpen.value).toBe(false);
    expect(menu.query.value).toBe('');
    expect(document.activeElement).toBe(trigger);
    app.unmount();
  });

  it('goes to the last row on Up when focus is on no row, and not to the field', async () => {
    const { input, rows, press, app } = await open([alice, bob, carol]);
    document.activeElement.blur();
    press('ArrowUp', { target: document.body });
    expect(document.activeElement).toBe(rows()[2]);
    expect(document.activeElement).not.toBe(input);
    app.unmount();
  });

  it('closes after Select all in a menu that does not keep its panel open, with focus on the trigger', async () => {
    const pickAll = vi.fn();
    const { menu, trigger, app } = await open([alice, bob], { role: 'menuitemcheckbox', keepOpen: false, pickAll });
    menu.pick(0);
    expect(pickAll).toHaveBeenCalledWith(['alice', 'bob'], true);
    expect(menu.isOpen.value).toBe(false);
    expect(document.activeElement).toBe(trigger);
    app.unmount();
  });

  it('closes on Tab from the field', async () => {
    const { menu, press, app } = await open([alice, bob]);
    press('Tab');
    expect(menu.isOpen.value).toBe(false);
    app.unmount();
  });

  it('steps a closed radio trigger through every item after a query', async () => {
    const step = vi.fn();
    const items = [alice, { key: 'albert', label: 'Albert', checked: true }, bob];
    const el = document.createElement('div');
    const { menu, app } = setup(items, ref(el), { searchable: true, step });
    menu.query.value = 'al';
    menu.hide();
    menu.triggerKeydown({ key: 'ArrowDown', preventDefault() {}, currentTarget: document.body });
    expect(step).toHaveBeenCalledWith('bob');
    app.unmount();
  });
});
