// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SearchInput from '@/components/controls/SearchInput.vue';
import autofocus from '@/directives/autofocus.js';

let app;
const host = document.createElement('div');

// Renders the control with the props and slots into the host, and returns its root element.
function mount(props, slots) {
  app = createApp({ render: () => h(SearchInput, { 'aria-label': 'Filter', ...props }, slots) });
  app.directive('autofocus', autofocus);
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('SearchInput', () => {
  it('has the search-input and control-field classes on its root', () => {
    const el = mount({});
    expect(el.classList.contains('search-input')).toBe(true);
    expect(el.classList.contains('control-field')).toBe(true);
  });

  it('names the input with the label', () => {
    expect(mount({ 'aria-label': 'Filter tickets' }).querySelector('input').getAttribute('aria-label')).toBe(
      'Filter tickets',
    );
  });

  it('puts class on the root and other attributes on the input', () => {
    const el = mount({ class: 'x', role: 'combobox' });
    expect(el.classList.contains('x')).toBe(true);
    expect(el.querySelector('input').classList.contains('x')).toBe(false);
    expect(el.querySelector('input').getAttribute('role')).toBe('combobox');
    expect(el.hasAttribute('role')).toBe(false);
  });

  it('disables the input and marks the root disabled', () => {
    const el = mount({ disabled: true });
    expect(el.querySelector('input').disabled).toBe(true);
    expect(el.classList.contains('control-field-disabled')).toBe(true);
  });

  it('shows the slash hint while the field is empty', () => {
    expect(mount({ shortcut: true }).querySelector('.kbd').textContent).toBe('/');
  });

  it('replaces the hint with a clear button that empties the field', async () => {
    const model = ref('abc');
    const el = mount({
      clearable: true,
      modelValue: model.value,
      'onUpdate:modelValue': (v) => (model.value = v),
    });
    expect(el.querySelector('.kbd')).toBeNull();
    el.querySelector('.search-input-clear').click();
    await nextTick();
    expect(model.value).toBe('');
  });

  it('shows the clear button on an empty field with persistentClear', () => {
    const el = mount({ clearable: true, persistentClear: true, modelValue: '' });
    expect(el.querySelector('button[aria-label="Clear search"]')).not.toBeNull();
    expect(el.querySelector('.kbd')).toBeNull();
  });

  it('emits click:clear before it empties the field', async () => {
    const model = ref('pla');
    let seen;
    const el = mount({
      clearable: true,
      modelValue: model.value,
      'onUpdate:modelValue': (v) => (model.value = v),
      'onClick:clear': () => (seen = model.value),
    });
    el.querySelector('.search-input-clear').click();
    await nextTick();
    expect(seen).toBe('pla');
    expect(model.value).toBe('');
  });

  it('emits click:clear from an empty field', () => {
    let count = 0;
    const el = mount({ clearable: true, persistentClear: true, modelValue: '', 'onClick:clear': () => count++ });
    el.querySelector('.search-input-clear').click();
    expect(count).toBe(1);
  });

  it('disables the clear button while the field is disabled', () => {
    const el = mount({ clearable: true, disabled: true, modelValue: 'abc' });
    expect(el.querySelector('.search-input-clear').disabled).toBe(true);
  });

  it('keeps the clear button enabled while the field is enabled', () => {
    const el = mount({ clearable: true, modelValue: 'abc' });
    expect(el.querySelector('.search-input-clear').disabled).toBe(false);
  });

  it('adds the plain variant class to the field', () => {
    expect(mount({ variant: 'plain' }).classList.contains('control-field-variant-plain')).toBe(true);
  });

  it('replaces the default icon with the prepend slot', () => {
    const el = mount({}, { prepend: () => h('i', { class: 'custom' }) });
    expect(el.querySelector('.custom')).not.toBeNull();
    expect(el.querySelector('svg')).toBeNull();
  });
});
