// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';

let app;
const host = document.createElement('div');

// Runs the setup inside a mounted component, which gives useAttrs an instance, and returns what the setup returns.
function setupIn(setup, attrs) {
  let result;
  const Probe = {
    setup() {
      result = setup();
      return () => h('div');
    },
  };
  app = createApp({ render: () => h(Probe, attrs) });
  app.mount(host);
  return result;
}

afterEach(() => app?.unmount());

describe('useSplitAttrs', () => {
  it('gives the class and style to the root', () => {
    const { rootAttrs } = setupIn(() => useSplitAttrs(), {
      class: 'field',
      style: { color: 'red' },
    });
    expect(rootAttrs.value.class).toBe('field');
    expect(rootAttrs.value.style).toEqual({ color: 'red' });
  });

  it('gives the other attributes to the element', () => {
    const onKeydown = () => {};
    const { elementAttrs } = setupIn(() => useSplitAttrs(), {
      id: 'name-1',
      'aria-label': 'Name',
      onKeydown,
    });
    expect(elementAttrs.value).toEqual({ id: 'name-1', 'aria-label': 'Name', onKeydown });
  });

  it('follows an attribute that changes', async () => {
    const attrs = reactive({ 'aria-activedescendant': 'a' });
    const { elementAttrs } = setupIn(() => useSplitAttrs(), attrs);
    expect(elementAttrs.value['aria-activedescendant']).toBe('a');
    attrs['aria-activedescendant'] = 'b';
    await nextTick();
    expect(elementAttrs.value['aria-activedescendant']).toBe('b');
  });

  it('keeps the class and style off the element', () => {
    const { elementAttrs } = setupIn(() => useSplitAttrs(), { class: 'field', style: { color: 'red' }, id: 'a' });
    expect(elementAttrs.value).not.toHaveProperty('class');
    expect(elementAttrs.value).not.toHaveProperty('style');
  });
});
