// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlGroup from '@/components/controls/ControlGroup.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import ControlSelection from '@/components/controls/ControlSelection.vue';

let app;
let root;

/**
 * Mounts a component with props and slots into a fresh element.
 *
 * @param {object} component - The component to mount.
 * @param {object} [props] - The props and attributes to pass.
 * @param {object} [slots] - The slot functions to pass.
 * @returns {HTMLElement} The element the component mounted in.
 */
const mount = (component, props = {}, slots = {}) => {
  root = document.createElement('div');
  document.body.appendChild(root);
  app = createApp({ render: () => h(component, props, slots) });
  app.mount(root);

  return root;
};

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('ControlLabel', () => {
  it('renders a label bound to its control', () => {
    const el = mount(ControlLabel, { for: 'name' }, { default: () => 'Name' });
    const label = el.querySelector('label.control-label');
    expect(label.getAttribute('for')).toBe('name');
    expect(label.textContent).toBe('Name');
    expect(el.querySelector('.control-label-required')).toBeNull();
  });

  it('marks a required control and hides the mark from assistive technology', () => {
    const el = mount(ControlLabel, { for: 'name', required: true }, { default: () => 'Name' });
    const mark = el.querySelector('.control-label-required');
    expect(mark.getAttribute('aria-hidden')).toBe('true');
  });

  it('lets an id attribute reach the label', () => {
    const el = mount(ControlLabel, { for: 'name', id: 'name-label' });
    expect(el.querySelector('label').id).toBe('name-label');
  });

  it('draws the inline look with inline', () => {
    const el = mount(ControlLabel, { for: 'name', inline: true }, { default: () => 'Name' });
    expect(el.querySelector('label').classList.contains('control-label-inline')).toBe(true);
    const plain = mount(ControlLabel, { for: 'name' }, { default: () => 'Name' });
    expect(plain.querySelector('label').classList.contains('control-label-inline')).toBe(false);
  });
});

describe('ControlField', () => {
  it('renders the box around the native element', () => {
    const el = mount(ControlField, {}, { default: () => h('input') });
    const field = el.firstElementChild;
    expect(field.classList.contains('control-field')).toBe(true);
    expect(field.classList.contains('invalid')).toBe(false);
    expect(field.classList.contains('disabled')).toBe(false);
    expect(field.classList.contains('control-field-variant-plain')).toBe(false);
    expect(field.classList.contains('control-field-variant-outline')).toBe(true);
    expect(field.querySelector('input')).not.toBeNull();
    expect(el.querySelector('.control-field-prepend')).toBeNull();
    expect(el.querySelector('.control-field-append')).toBeNull();
  });

  it('shows its states and the plain variant', () => {
    const el = mount(ControlField, { invalid: true, disabled: true, variant: 'plain' });
    const field = el.firstElementChild;
    expect(field.classList.contains('control-field-invalid')).toBe(true);
    expect(field.classList.contains('control-field-disabled')).toBe(true);
    expect(field.classList.contains('control-field-variant-plain')).toBe(true);
  });

  it('renders prepend and append when given', () => {
    const el = mount(ControlField, {}, { prepend: () => 'P', append: () => 'A' });
    expect(el.querySelector('.control-field-prepend').textContent).toBe('P');
    expect(el.querySelector('.control-field-append').textContent).toBe('A');
  });
});

describe('ControlHint', () => {
  it('renders a paragraph with its id', () => {
    const el = mount(ControlHint, { id: 'hint-1' }, { default: () => 'Help' });
    const hint = el.querySelector('p.control-hint');
    expect(hint.id).toBe('hint-1');
    expect(hint.textContent).toBe('Help');
  });
});

describe('ControlErrorMessages', () => {
  it('renders one item per message', () => {
    const el = mount(ControlErrorMessages, { id: 'err-1', messages: ['One', 'Two'] });
    const list = el.querySelector('ul.control-error-messages');
    expect(list.id).toBe('err-1');
    expect([...list.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['One', 'Two']);
  });
});

describe('ControlGroup', () => {
  it('renders a fieldset named by its legend', () => {
    const el = mount(ControlGroup, { legend: 'Done column' }, { default: () => h('p', 'Body') });
    const legend = el.querySelector('fieldset.control-group > legend.control-group-legend');
    expect(legend.textContent).toBe('Done column');
    expect(el.querySelector('fieldset p').textContent).toBe('Body');
  });
});

describe('ControlSelection', () => {
  it('sends class to the label and other attributes to the input', () => {
    const el = mount(ControlSelection, { type: 'radio', value: 'a', class: 'mine', name: 'choice' });
    const label = el.querySelector('label.control-selection');
    expect(label.classList.contains('mine')).toBe(true);
    const input = label.querySelector('input.control-selection-input');
    expect(input.type).toBe('radio');
    expect(input.name).toBe('choice');
    expect(input.classList.contains('mine')).toBe(false);
  });

  it('passes the checked state to the visual slot', () => {
    let seen;
    mount(
      ControlSelection,
      { type: 'radio', value: 'a', modelValue: 'a' },
      {
        visual: ({ checked }) => {
          seen = checked;

          return h('i');
        },
      },
    );
    expect(seen).toBe(true);
  });

  it('updates its model on change', async () => {
    const model = ref('');
    const el = mount(ControlSelection, {
      type: 'radio',
      value: 'a',
      modelValue: model.value,
      'onUpdate:modelValue': (value) => {
        model.value = value;
      },
    });
    const input = el.querySelector('input');
    input.checked = true;
    input.dispatchEvent(new Event('change'));
    await nextTick();
    expect(model.value).toBe('a');
  });
});
