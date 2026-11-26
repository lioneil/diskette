// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import RadioGroup from '@/components/controls/RadioGroup.vue';
import RadioOption from '@/components/controls/RadioOption.vue';

let app;
const root = document.body.appendChild(document.createElement('div'));

// Mounts a group labelled "Pick one" with options a (given hint) and b, bound to choice.
function render(hint, choice = ref('a'), groupProps = ref({})) {
  app = createApp({
    render: () =>
      h(
        RadioGroup,
        {
          label: 'Pick one',
          ...groupProps.value,
          modelValue: choice.value,
          'onUpdate:modelValue': (v) => (choice.value = v),
        },
        () => [
          h(RadioOption, { value: 'a', hint }, () => 'Choice A'),
          h(RadioOption, { value: 'b' }, () => 'Choice B'),
        ],
      ),
  });
  app.mount(root);
  return { choice, groupProps, inputs: [...root.querySelectorAll('input[type="radio"]')] };
}

afterEach(() => app?.unmount());

describe('RadioGroup', () => {
  it('draws a fieldset whose legend is the label', () => {
    render();
    expect(root.querySelector('fieldset.radio-group > legend').textContent).toBe('Pick one');
  });

  it('gives its options one name and checks the chosen one', () => {
    const { inputs } = render();
    expect(inputs).toHaveLength(2);
    expect(inputs[0].name).not.toBe('');
    expect(inputs[1].name).toBe(inputs[0].name);
    expect(inputs.map((i) => i.checked)).toEqual([true, false]);
  });

  it('sets its v-model when an option is chosen', async () => {
    const { choice, inputs } = render();
    inputs[1].checked = true;
    inputs[1].dispatchEvent(new Event('change'));
    await nextTick();
    expect(choice.value).toBe('b');
    expect(inputs[1].checked).toBe(true);
  });
});

describe('RadioGroup as a form control', () => {
  it('shows its hint under the options and describes the group with it', () => {
    const { inputs } = render(undefined, ref('a'), ref({ hint: 'Applies to this browser' }));
    const fieldset = root.querySelector('fieldset');
    const hint = root.querySelector('.control-details .control-hint');
    expect(fieldset.getAttribute('aria-describedby')).toBe(hint.id);
    expect(hint.textContent.trim()).toBe('Applies to this browser');
    const details = root.querySelector('.control-details');
    expect(inputs[1].compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows its errors in place of the hint', () => {
    render(undefined, ref('a'), ref({ hint: 'Applies to this browser', errorMessages: ['Pick a theme'] }));
    const fieldset = root.querySelector('fieldset');
    const errors = root.querySelector('.control-error-messages');
    expect(fieldset.getAttribute('aria-describedby')).toBe(errors.id);
    expect(errors.textContent).toContain('Pick a theme');
    expect(root.textContent).not.toContain('Applies to this browser');
  });

  it('disables every option while disabled', async () => {
    const groupProps = ref({});
    const { inputs } = render(undefined, ref('a'), groupProps);
    const fieldset = root.querySelector('fieldset');
    expect(fieldset.disabled).toBe(false);
    groupProps.value = { disabled: true };
    await nextTick();
    expect(fieldset.disabled).toBe(true);
    // happy-dom does not disable inputs under a disabled fieldset, so check the fieldset and that the options are in it.
    expect(inputs.every((input) => input.closest('fieldset') === fieldset)).toBe(true);
  });
});

describe('RadioOption', () => {
  it('shows its hint under the label and describes the radio with it', () => {
    const { inputs } = render('Used when nothing else applies.');
    const hint = document.getElementById(inputs[0].getAttribute('aria-describedby'));
    expect(hint).toBe(root.querySelector('.radio-option-hint'));
    expect(hint.tagName).toBe('P');
    expect(hint.classList.contains('control-hint')).toBe(true);
    expect(hint.textContent.trim()).toBe('Used when nothing else applies.');
  });

  it('has no hint and no description without a hint', () => {
    const { inputs } = render();
    expect(inputs[0].hasAttribute('aria-describedby')).toBe(false);
    expect(root.querySelector('.radio-option-hint')).toBeNull();
  });
});
