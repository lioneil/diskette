// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TextArea from '@/components/controls/TextArea.vue';

let app;
const host = document.createElement('div');

// Renders the control with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(TextArea, props) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('TextArea', () => {
  it('shows the label for the textarea', () => {
    const el = mount({ label: 'Title' });
    const label = el.querySelector('label.field-label');
    expect(label.textContent).toBe('Title');
    expect(label.getAttribute('for')).toBe(el.querySelector('textarea').id);
  });

  it('shows the first error message and marks the field invalid', () => {
    const el = mount({ errorMessages: ['Required', 'Too long'] });
    const hints = el.querySelectorAll('p.field-hint');
    expect(hints).toHaveLength(1);
    expect(hints[0].textContent).toBe('Required');
    expect(el.classList.contains('invalid')).toBe(true);
    const control = el.querySelector('textarea');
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
    expect(el.querySelector('textarea').getAttribute('aria-describedby')).toBe(hint.id);
    expect(el.classList.contains('invalid')).toBe(false);
  });

  it('hides the hint while an error shows', () => {
    const el = mount({ hint: 'Short', errorMessages: 'Required' });
    const hints = el.querySelectorAll('p.field-hint');
    expect(hints).toHaveLength(1);
    expect(hints[0].textContent).toBe('Required');
  });

  it('disables the textarea', () => {
    const el = mount({ disabled: true });
    expect(el.querySelector('textarea').disabled).toBe(true);
  });
});
