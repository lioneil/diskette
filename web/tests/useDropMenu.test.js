// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, ref } from 'vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// Runs useDropMenu inside a mounted component, since it registers an unmount hook.
function setup(items, panel = ref(null)) {
  const props = reactive({ items, role: 'menuitemradio', keepOpen: false, name: '' });
  let result;
  const app = createApp({
    setup() {
      result = useDropMenu(props, () => {}, panel);
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return { props, menu: result, app };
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
    const panel = ref({ offsetWidth: 220, offsetHeight: 72, querySelectorAll: () => [], contains: () => false });
    const { menu, app } = setup(plain, panel);
    const trigger = { getBoundingClientRect: () => ({ top: 740, bottom: 772, left: 23, right: 243 }), focus() {} };
    await menu.show(trigger);
    expect(menu.isPhone.value).toBe(true);
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('scroll'));
    expect(menu.open.value).toBe(true);
    menu.hide();
    app.unmount();
  });
});

describe('pick', () => {
  it('ignores a disabled item and picks an enabled one', () => {
    const picked = vi.fn();
    const props = reactive({
      items: [
        { key: 'a', label: 'A', disabled: true },
        { key: 'b', label: 'B' },
      ],
      role: 'menuitem',
      keepOpen: false,
      name: '',
    });
    let menu;
    const app = createApp({
      setup() {
        menu = useDropMenu(props, picked, ref(null));
        return () => h('div');
      },
    });
    app.mount(document.createElement('div'));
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
