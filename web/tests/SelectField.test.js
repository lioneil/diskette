// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SelectField from '@/components/controls/SelectField.vue';
import autofocus from '@/directives/autofocus.js';

let app;
const host = document.createElement('div');
const items = [
  { key: 'task', label: 'Task', checked: true },
  { key: 'bug', label: 'Bug' },
];

// Renders the control with the props and slots into the host, and returns its root element.
function mount(props, slots) {
  app = createApp({ render: () => h(SelectField, { items, label: 'Type', value: 'Task', ...props }, slots) });
  app.directive('autofocus', autofocus);
  document.body.append(host);
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => {
  app?.unmount();
  host.remove();
});

describe('SelectField', () => {
  it('keeps an empty 16 px line for the hint or error by default', () => {
    const el = mount({});
    const details = el.querySelector('.control-details');
    expect(details.classList.contains('control-details-reserved')).toBe(true);
    expect(details.textContent).toBe('');
  });

  it('renders no line with hide-details', () => {
    expect(mount({ hideDetails: true }).querySelector('.control-details')).toBeNull();
  });

  it('shows an error in the line and marks the button invalid', () => {
    const el = mount({ errorMessages: 'Pick one' });
    const list = el.querySelector('ul.control-error-messages');
    const button = el.querySelector('button');
    expect(list.textContent).toBe('Pick one');
    expect(button.getAttribute('aria-invalid')).toBe('true');
    expect(button.getAttribute('aria-describedby')).toBe(list.id);
    expect(el.querySelector('.select-button').classList.contains('control-field-invalid')).toBe(true);
  });

  it('shows the hint while there is no error', () => {
    const el = mount({ hint: 'The kind of work' });
    expect(el.querySelector('.control-details').textContent).toBe('The kind of work');
    expect(el.querySelector('button').getAttribute('aria-describedby')).toBeTruthy();
  });

  it('names the button with the label and the value', () => {
    const el = mount({ id: 'type-value' });
    const label = el.querySelector('.control-label');
    const button = el.querySelector('button');
    expect(label.textContent).toBe('Type');
    expect(button.id).toBe('type-value');
    expect(button.getAttribute('aria-labelledby')).toBe(`${label.id} type-value`);
    expect(label.getAttribute('for')).toBe('type-value');
  });

  it("keeps a caller's aria-labelledby when it has no label", () => {
    const el = mount({ label: '', 'aria-labelledby': 'title type-value', id: 'type-value' });
    expect(el.querySelector('button').getAttribute('aria-labelledby')).toBe('title type-value');
  });

  it('focuses the button on mount with autofocus', () => {
    const focus = vi.fn();
    const spy = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(focus);
    mount({ autofocus: true });
    expect(focus).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('draws the value and the prepend slot in the button', () => {
    const el = mount({}, { prepend: () => h('i', { class: 'lead' }) });
    expect(el.querySelector('button .lead')).not.toBeNull();
    expect(el.querySelector('.select-button-value').textContent).toBe('Task');
  });

  it('emits pick with the item key', async () => {
    const onPick = vi.fn();
    const el = mount({ onPick });
    el.querySelector('button').click();
    await new Promise((resolve) => setTimeout(resolve));
    const row = [...document.querySelectorAll('[role="menuitemradio"]')].find((r) => r.textContent.includes('Bug'));
    row.click();
    expect(onPick).toHaveBeenCalledWith('bug');
  });

  it('emits step with the item key when an arrow key changes the closed button', () => {
    const onStep = vi.fn();
    const el = mount({ onStep });
    el.querySelector('button').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(onStep).toHaveBeenCalledWith('bug');
  });

  it('lays its label beside the button with inline', () => {
    expect(mount({ inline: true }).classList.contains('select-field-inline')).toBe(true);
    expect(mount({}).classList.contains('select-field-inline')).toBe(false);
  });

  it('passes its size to the button', () => {
    const el = mount({ size: 'small' });
    expect(el.querySelector('.select-button').classList.contains('select-button-small')).toBe(true);
  });

  it('gives the label the inline look with inline', () => {
    const el = mount({ inline: true });
    expect(el.querySelector('.control-label').classList.contains('control-label-inline')).toBe(true);
  });

  it('disables the button', () => {
    expect(mount({ disabled: true }).querySelector('button').disabled).toBe(true);
  });

  it('forwards a named search field to its menu', async () => {
    const el = mount({ searchable: true, searchAriaLabel: 'Search types' });
    el.querySelector('button').click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('input[aria-label="Search types"]')).not.toBeNull();
  });

  it('draws no field by default', async () => {
    const el = mount({});
    el.querySelector('button').click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('input[aria-label]')).toBeNull();
  });
});
