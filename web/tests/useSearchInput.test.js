// @vitest-environment happy-dom
import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useSearchInput } from '@/composables/useSearchInput.js';

// A search field holding text, attached to the page so it can take focus.
const field = (text = 'cache', clearable = true) => {
  const el = document.createElement('input');
  document.body.append(el);
  const model = ref(text);
  return { el, model, ...useSearchInput(model, ref(el), () => clearable) };
};

// An Escape keydown that records whether a handler claimed it.
const escape = () => new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });

describe('the search field', () => {
  it('clears its text and takes focus back', () => {
    const { el, model, clear } = field();
    clear();
    expect(model.value).toBe('');
    expect(document.activeElement).toBe(el);
  });

  it('clears on Escape while it holds text, and claims the key', () => {
    const { model, onKeydown } = field();
    const e = escape();
    onKeydown(e);
    expect(model.value).toBe('');
    expect(e.defaultPrevented).toBe(true);
  });

  it('leaves Escape alone when it is empty', () => {
    const { onKeydown } = field('');
    const e = escape();
    onKeydown(e);
    expect(e.defaultPrevented).toBe(false);
  });

  it('ignores other keys', () => {
    const { model, onKeydown } = field();
    onKeydown(new KeyboardEvent('keydown', { key: 'a', cancelable: true }));
    expect(model.value).toBe('cache');
  });

  it('leaves Escape alone on a field that does not clear', () => {
    const { model, onKeydown } = field('cache', false);
    const e = escape();
    onKeydown(e);
    expect(model.value).toBe('cache');
    expect(e.defaultPrevented).toBe(false);
  });
});
