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
  it('has the text-area class on its root', () => {
    expect(mount({}).classList.contains('text-area')).toBe(true);
  });

  it('shows the label for the textarea', () => {
    const el = mount({ label: 'Title' });
    const label = el.querySelector('label.control-label');
    expect(label.textContent).toBe('Title');
    expect(label.getAttribute('for')).toBe(el.querySelector('textarea').id);
  });

  it('uses a passed id for the textarea and the label', () => {
    const el = mount({ label: 'Title', id: 'body-input' });
    expect(el.querySelector('textarea').id).toBe('body-input');
    expect(el.querySelector('label').getAttribute('for')).toBe('body-input');
  });

  it('lists every error message and marks the field invalid', () => {
    const el = mount({ errorMessages: ['Required', 'Too long'] });
    const list = el.querySelector('ul.control-error-messages');
    expect(list.querySelectorAll('li')).toHaveLength(2);
    expect(el.classList.contains('text-area-invalid')).toBe(true);
    const control = el.querySelector('textarea');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe(list.id);
  });

  it('accepts a single error message string', () => {
    const el = mount({ errorMessages: 'Required' });
    expect(el.querySelectorAll('ul.control-error-messages li')).toHaveLength(1);
    expect(el.classList.contains('text-area-invalid')).toBe(true);
  });

  it('shows the hint while there is no error', () => {
    const el = mount({ hint: 'Short' });
    const hint = el.querySelector('p.control-hint');
    expect(hint.textContent).toBe('Short');
    expect(el.querySelector('textarea').getAttribute('aria-describedby')).toBe(hint.id);
    expect(el.classList.contains('text-area-invalid')).toBe(false);
  });

  it('hides the hint while an error shows', () => {
    const el = mount({ hint: 'Short', errorMessages: 'Required' });
    expect(el.querySelector('p.control-hint')).toBeNull();
    expect(el.querySelector('ul.control-error-messages')).not.toBeNull();
  });

  it('disables the textarea', () => {
    const el = mount({ disabled: true });
    expect(el.querySelector('textarea').disabled).toBe(true);
  });

  it('puts class on the root and other attributes on the textarea', () => {
    const el = mount({ class: 'x', name: 'body' });
    expect(el.classList.contains('x')).toBe(true);
    expect(el.querySelector('textarea').getAttribute('name')).toBe('body');
    expect(el.hasAttribute('name')).toBe(false);
  });

  it('draws the plain variant', () => {
    const el = mount({ variant: 'plain' });
    expect(el.querySelector('.control-field').classList.contains('control-field-variant-plain')).toBe(true);
  });
});
