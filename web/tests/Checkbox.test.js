// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Checkbox from '@/components/controls/Checkbox.vue';

let app;
const root = document.body.appendChild(document.createElement('div'));

// Mounts a checkbox labelled "Pick it" bound to on, with the given extra props.
function render(extra = {}, on = ref(false), indeterminate = ref(false)) {
  app = createApp({
    render: () =>
      h(Checkbox, {
        label: 'Pick it',
        modelValue: on.value,
        indeterminate: indeterminate.value,
        'onUpdate:modelValue': (v) => (on.value = v),
        ...extra,
      }),
  });
  app.mount(root);
  return { on, input: root.querySelector('input') };
}

afterEach(() => app?.unmount());

describe('Checkbox', () => {
  it('draws a native checkbox input', () => {
    const { input } = render();
    expect(input.type).toBe('checkbox');
    expect(input.className).not.toContain('opacity');
    expect(input.closest('label').textContent.trim()).toBe('Pick it');
  });

  it('follows v-model', async () => {
    const { on, input } = render();
    input.click();
    await nextTick();
    expect(on.value).toBe(true);
    expect(input.checked).toBe(true);
    input.click();
    await nextTick();
    expect(on.value).toBe(false);
  });

  it('sets the indeterminate property from the prop', async () => {
    const mixed = ref(false);
    const { input } = render({}, ref(false), mixed);
    expect(input.indeterminate).toBe(false);
    mixed.value = true;
    await nextTick();
    expect(input.indeterminate).toBe(true);
    mixed.value = false;
    await nextTick();
    expect(input.indeterminate).toBe(false);
  });

  it('draws its label and hint', () => {
    render({ hint: 'Shown under it' });
    expect(root.textContent).toContain('Pick it');
    expect(root.querySelector('.control-hint').textContent).toBe('Shown under it');
  });

  it('disables the input', () => {
    const { input } = render({ disabled: true });
    expect(input.disabled).toBe(true);
  });

  it('sends other attributes to the input and class to the root', () => {
    const { input } = render({ class: 'outer', 'data-x': '1', tabindex: -1 });
    expect(input.getAttribute('data-x')).toBe('1');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.classList.contains('outer')).toBe(false);
    expect(root.firstElementChild.classList.contains('outer')).toBe(true);
  });
});
