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
  it('shows the label for the input', () => {
    const el = mount({ label: 'Title' });
    const label = el.querySelector('label.field-label');
    expect(label.textContent).toBe('Title');
    expect(label.getAttribute('for')).toBe(el.querySelector('input').id);
  });

  it('shows the first error message and marks the field invalid', () => {
    const el = mount({ errorMessages: ['Required', 'Too long'] });
    const hints = el.querySelectorAll('p.field-hint');
    expect(hints).toHaveLength(1);
    expect(hints[0].textContent).toBe('Required');
    expect(el.classList.contains('invalid')).toBe(true);
    const control = el.querySelector('input');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe(hints[0].id);
  });

  it('accepts a single error message string', () => {
    const el = mount({ errorMessages: 'Required' });
    expect(el.querySelector('p.field-hint').textContent).toBe('Required');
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
    const hints = el.querySelectorAll('p.field-hint');
    expect(hints).toHaveLength(1);
    expect(hints[0].textContent).toBe('Required');
  });

  it('disables the input', () => {
    const el = mount({ disabled: true });
    expect(el.querySelector('input').disabled).toBe(true);
  });

  it('passes other attributes to the input', () => {
    const el = mount({ name: 'title' });
    expect(el.querySelector('input').getAttribute('name')).toBe('title');
    expect(el.hasAttribute('name')).toBe(false);
  });
});
