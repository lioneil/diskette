// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Switch from '@/components/controls/Switch.vue';

let app;
const root = document.body.appendChild(document.createElement('div'));

// Mounts a switch labelled "Show it" bound to on, with the given extra props.
function render(extra = {}, on = ref(false)) {
  app = createApp({
    render: () =>
      h(Switch, {
        label: 'Show it',
        modelValue: on.value,
        'onUpdate:modelValue': (v) => (on.value = v),
        ...extra,
      }),
  });
  app.mount(root);
  return { on, input: root.querySelector('input') };
}

afterEach(() => app?.unmount());

describe('Switch', () => {
  it('is a checkbox with the switch role, named by its label', () => {
    const { input } = render();
    expect(input.type).toBe('checkbox');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.closest('label').textContent.trim()).toBe('Show it');
  });

  it('follows its model', () => {
    const { input } = render({}, ref(true));
    expect(input.checked).toBe(true);
  });

  it('turns on with a click and off with a second click', async () => {
    const { on, input } = render();
    input.click();
    await nextTick();
    expect(on.value).toBe(true);
    input.click();
    await nextTick();
    expect(on.value).toBe(false);
  });

  it('is described by its hint', () => {
    const { input } = render({ hint: 'Why it matters' });
    const hint = root.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(hint.textContent).toBe('Why it matters');
  });

  it('shows its errors in place of its hint', () => {
    const { input } = render({ hint: 'Why it matters', errorMessages: 'Required' });
    expect(root.textContent).not.toContain('Why it matters');
    const errors = root.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(errors.textContent).toContain('Required');
  });

  it('renders no details line with hideDetails true', () => {
    const { input } = render({ hint: 'Why it matters', hideDetails: true });
    expect(root.textContent).not.toContain('Why it matters');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it('does not toggle while disabled', async () => {
    const { on, input } = render({ disabled: true });
    expect(input.disabled).toBe(true);
    input.click();
    await nextTick();
    expect(on.value).toBe(false);
  });

  it('passes its attributes to the input and its class to the root', () => {
    const { input } = render({ 'aria-label': 'Epics', name: 'epics', class: 'extra' });
    expect(input.getAttribute('aria-label')).toBe('Epics');
    expect(input.getAttribute('name')).toBe('epics');
    expect(input.classList.contains('extra')).toBe(false);
    expect(root.firstElementChild.classList.contains('extra')).toBe(true);
  });
});
