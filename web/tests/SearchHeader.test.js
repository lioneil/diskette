// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import autofocus from '@/directives/autofocus.js';

let app;
let query;
const host = document.createElement('div');
document.body.appendChild(host);

// Reduced motion on, so the field opens and closes at once and happy-dom needs no animation.
beforeEach(() => {
  window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
});

afterEach(() => app?.unmount());

// Mounts the search header with the model, the default slot `Board` and the `append` slot `Menus`.
function mount(initial = '', props = {}, slots = { default: () => 'Board', append: () => 'Menus' }) {
  query = ref(initial);
  app = createApp({
    render: () =>
      h(
        SearchHeader,
        {
          ariaLabel: 'Filter by code or title',
          shortcut: '/',
          modelValue: query.value,
          'onUpdate:modelValue': (v) => (query.value = v),
          ...props,
        },
        slots,
      ),
  });
  app.directive('autofocus', autofocus);
  app.mount(host);
  return host.firstElementChild;
}

const settle = async () => {
  await nextTick();
  await nextTick();
};
const searchButton = () => host.querySelector('[data-component="SearchHeaderButton"]');
const input = () => host.querySelector('input');
const clearButton = () => host.querySelector('[aria-label="Clear search"]');
const closedFace = () => host.querySelector('.search-header-closed');
const root = () => host.querySelector('.search-header');

describe('SearchHeader', () => {
  it('shows the slots and a named button while closed', () => {
    mount();
    const button = searchButton();
    expect(button.getAttribute('aria-label')).toBe('Filter by code or title');
    expect(button.getAttribute('title')).toBe('Filter by code or title (/)');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('/');
    expect(root().hasAttribute('data-open')).toBe(false);
    expect(closedFace().textContent).toContain('Board');
    expect(closedFace().textContent).toContain('Menus');
    expect(input()).toBe(null);
  });

  it('leaves the search button out with hideButton and keeps both slots', () => {
    mount('', { hideButton: true });
    expect(searchButton()).toBe(null);
    expect(closedFace().textContent).toContain('Board');
    expect(closedFace().textContent).toContain('Menus');
  });

  it('keeps an open field open with its query when hideButton is set', async () => {
    const props = reactive({});
    mount('', props);
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    props.hideButton = true;
    await settle();
    expect(searchButton()).toBe(null);
    expect(input().value).toBe('pla');
    expect(root().hasAttribute('data-open')).toBe(true);
  });

  it('opens with focus in the field when the button is clicked', async () => {
    mount();
    searchButton().click();
    await settle();
    expect(root().hasAttribute('data-open')).toBe(true);
    expect(input().getAttribute('aria-label')).toBe('Filter by code or title');
    expect(document.activeElement).toBe(input());
    expect(input().placeholder).toBe('Filter by code or title');
  });

  it('opens on "/"', async () => {
    mount();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await settle();
    expect(document.activeElement).toBe(input());
  });

  it('ignores "/" while the header is inside an inert element', async () => {
    host.setAttribute('inert', '');
    try {
      mount();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
      await settle();
      expect(root().hasAttribute('data-open')).toBe(false);
      expect(input()).toBe(null);
    } finally {
      host.removeAttribute('inert');
    }
  });

  it('ignores "/" while the button is hidden', async () => {
    mount('', { hideButton: true });
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await settle();
    expect(root().hasAttribute('data-open')).toBe(false);
    expect(input()).toBe(null);
  });

  it('keeps the field open and focused on "/" while open with text, with no second open', async () => {
    mount('pla');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    await settle();
    expect(input().value).toBe('pla');
    expect(host.querySelectorAll('input').length).toBe(1);
    expect(document.activeElement).toBe(input());
  });

  it('starts open when the query is set', () => {
    mount('pla');
    expect(input().value).toBe('pla');
  });

  it('empties the field and keeps it open on clear with text', async () => {
    mount();
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    clearButton().click();
    await settle();
    expect(query.value).toBe('');
    expect(input()).not.toBe(null);
    expect(document.activeElement).toBe(input());
  });

  it('closes and focuses the button on clear with no text', async () => {
    mount();
    searchButton().click();
    await settle();
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: clearButton() }));
    await settle();
    expect(input()).not.toBe(null);
    clearButton().click();
    await settle();
    expect(input()).toBe(null);
    expect(root().hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(searchButton());
  });

  it('closes with an empty query on Escape and focuses the button', async () => {
    mount();
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    await settle();
    expect(query.value).toBe('');
    expect(input()).toBe(null);
    expect(document.activeElement).toBe(searchButton());
    expect(event.defaultPrevented).toBe(true);
  });

  it('closes when focus leaves an empty field', async () => {
    mount();
    searchButton().click();
    await settle();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    await settle();
    expect(input()).toBe(null);
    expect(document.activeElement).not.toBe(searchButton());
    outside.remove();
  });

  it('closes without moving focus when its query is emptied from outside while focus is elsewhere', async () => {
    mount('pla');
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    query.value = '';
    await settle();
    expect(input()).toBe(null);
    expect(root().hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('stays open when its query is emptied while focus is in the field', async () => {
    mount('pla');
    input().focus();
    query.value = '';
    await settle();
    expect(input()).not.toBe(null);
    expect(document.activeElement).toBe(input());
  });

  it('stays open when focus leaves a field with text', async () => {
    mount();
    searchButton().click();
    await settle();
    query.value = 'pla';
    await settle();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    await settle();
    expect(input()).not.toBe(null);
    outside.remove();
  });

  it('works without PageHeader', async () => {
    const el = mount('', {}, { default: () => 'Epics', append: () => '+' });
    expect(el.classList.contains('search-header')).toBe(true);
    searchButton().click();
    await settle();
    expect(input()).not.toBe(null);
  });
});

describe('SearchHeader keyboard paths from the clear button', () => {
  it('closes an empty field when focus leaves it from the clear button', async () => {
    mount();
    searchButton().click();
    await settle();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    clearButton().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    await settle();
    expect(input()).toBe(null);
    outside.remove();
  });

  it('closes on Escape from the clear button and focuses the search button', async () => {
    mount();
    searchButton().click();
    await settle();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    clearButton().dispatchEvent(event);
    await settle();
    expect(input()).toBe(null);
    expect(document.activeElement).toBe(searchButton());
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('SearchHeader with motion', () => {
  let animations;
  const spots = { button: { left: 300, top: 24 }, field: { left: 20, top: 24 } };

  // An animation whose `finished` promise the test settles.
  const makeAnimation = (keyframes, options) => {
    let finish;
    const animation = {
      keyframes,
      options,
      cancel: vi.fn(),
      finished: new Promise((resolve) => (finish = resolve)),
      finish: () => finish(),
    };
    animations.push(animation);
    return animation;
  };

  beforeEach(() => {
    animations = [];
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    Element.prototype.animate = vi.fn(makeAnimation);
    // A box that is not laid out measures as zeros, as in a browser; the others sit at the spots above.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const unlaidOut = this.closest('[style*="display: none"]');
      const spot = this.closest('.search-header-closed') ? spots.button : spots.field;
      const { left, top } = unlaidOut ? { left: 0, top: 0 } : spot;
      return { left, top, right: left, bottom: top, width: 0, height: 0, x: left, y: top };
    });
  });

  afterEach(() => {
    delete Element.prototype.animate;
    vi.restoreAllMocks();
  });

  const openField = async () => {
    mount();
    searchButton().click();
    await settle();
  };

  it('flies the magnifier from the button for 280 ms when opening', async () => {
    await openField();
    expect(animations).toHaveLength(1);
    expect(animations[0].options.duration).toBe(280);
    expect(animations[0].keyframes[0].transform).toBe('translate(280px, 0px)');
  });

  it('flies back to the button for 240 ms and stays open until the flight ends', async () => {
    await openField();
    animations.length = 0;
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    await settle();
    expect(animations).toHaveLength(1);
    expect(animations[0].options).toMatchObject({ duration: 240, fill: 'forwards' });
    expect(root().hasAttribute('data-closing')).toBe(true);
    expect(input()).not.toBe(null);
    animations[0].finish();
    await settle();
    expect(input()).toBe(null);
    expect(root().hasAttribute('data-open')).toBe(false);
    expect(root().hasAttribute('data-closing')).toBe(false);
    expect(document.activeElement).toBe(searchButton());
  });

  it('starts the closing flight at the button spot, never at the origin', async () => {
    await openField();
    animations.length = 0;
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    expect(animations[0].keyframes).toEqual([{ transform: 'none' }, { transform: 'translate(280px, 0px)' }]);
  });

  it('ignores a second close while the flight runs', async () => {
    await openField();
    animations.length = 0;
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    clearButton().click();
    await settle();
    expect(animations).toHaveLength(1);
  });

  it('cancels the flight and keeps the field focused when opened during it', async () => {
    await openField();
    animations.length = 0;
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    searchButton().click();
    await settle();
    expect(animations[0].cancel).toHaveBeenCalled();
    expect(root().hasAttribute('data-closing')).toBe(false);
    expect(input()).not.toBe(null);
    expect(document.activeElement).toBe(input());
  });

  it('cancels the flight when unmounted', async () => {
    await openField();
    animations.length = 0;
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    app.unmount();
    expect(animations[0].cancel).toHaveBeenCalled();
    app = null;
  });
});
