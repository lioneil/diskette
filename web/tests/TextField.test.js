// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TextField from '@/components/controls/TextField.vue';

let app;
const host = document.createElement('div');

// Renders the control with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(TextField, props) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('TextField', () => {
  it('has the text-field class on its root', () => {
    expect(mount({}).classList.contains('text-field')).toBe(true);
  });

  it('shows the label for the input', () => {
    const el = mount({ label: 'Title' });
    const label = el.querySelector('label.control-label');
    expect(label.textContent).toBe('Title');
    expect(label.getAttribute('for')).toBe(el.querySelector('input').id);
  });

  it('draws no label without label text', () => {
    expect(mount({ label: '' }).querySelector('label')).toBeNull();
  });

  it('uses a passed id for the input and the label', () => {
    const el = mount({ label: 'Title', id: 'title-input' });
    expect(el.querySelector('input').id).toBe('title-input');
    expect(el.querySelector('label').getAttribute('for')).toBe('title-input');
  });

  it('lists every error message and marks the field invalid', () => {
    const el = mount({ errorMessages: ['Required', 'Too long'] });
    const list = el.querySelector('ul.control-error-messages');
    expect(list.querySelectorAll('li')).toHaveLength(2);
    expect(el.classList.contains('invalid')).toBe(true);
    const control = el.querySelector('input');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe(list.id);
  });

  it('accepts a single error message string', () => {
    const el = mount({ errorMessages: 'Required' });
    expect(el.querySelectorAll('ul.control-error-messages li')).toHaveLength(1);
    expect(el.classList.contains('invalid')).toBe(true);
  });

  it('shows the hint while there is no error', () => {
    const el = mount({ hint: 'Short' });
    const hint = el.querySelector('p.control-hint');
    expect(hint.textContent).toBe('Short');
    expect(el.querySelector('input').getAttribute('aria-describedby')).toBe(hint.id);
    expect(el.classList.contains('invalid')).toBe(false);
  });

  it('hides the hint while an error shows', () => {
    const el = mount({ hint: 'Short', errorMessages: 'Required' });
    expect(el.querySelector('p.control-hint')).toBeNull();
    expect(el.querySelector('ul.control-error-messages')).not.toBeNull();
  });

  it('marks a required field', () => {
    const el = mount({ label: 'Title', required: true });
    expect(el.querySelector('.control-label-required')).not.toBeNull();
    expect(el.querySelector('input').required).toBe(true);
  });

  it('disables the input', () => {
    const el = mount({ disabled: true });
    expect(el.querySelector('input').disabled).toBe(true);
  });

  it('puts class on the root and other attributes on the input', () => {
    const el = mount({ class: 'x', name: 'title' });
    expect(el.classList.contains('x')).toBe(true);
    expect(el.querySelector('input').classList.contains('x')).toBe(false);
    expect(el.querySelector('input').getAttribute('name')).toBe('title');
    expect(el.hasAttribute('name')).toBe(false);
  });

  it('adds the inherit size class', () => {
    expect(mount({ size: 'inherit' }).classList.contains('text-field-size-inherit')).toBe(true);
  });
});
