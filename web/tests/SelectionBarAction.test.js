// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';

let app;
const host = document.body.appendChild(document.createElement('div'));

// Renders the action with the props and slots into the host, and returns its root element.
function mount(props, slots) {
  app = createApp({ render: () => h(SelectionBarAction, { text: 'Move to sprint', ...props }, slots) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('SelectionBarAction', () => {
  it('is a button named by its text, with the text as its tooltip', () => {
    const el = mount();
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('aria-label')).toBe('Move to sprint');
    expect(el.getAttribute('title')).toBe('Move to sprint');
  });

  it('emits click once when it is clicked', () => {
    const onClick = vi.fn();
    const el = mount({ onClick });
    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is aria-disabled and not natively disabled, and a click emits nothing', () => {
    const onClick = vi.fn();
    const el = mount({ disabled: true, onClick });
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.hasAttribute('disabled')).toBe(false);
    el.focus();
    el.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(el);
  });

  it('has no aria-disabled while enabled', () => {
    expect(mount().hasAttribute('aria-disabled')).toBe(false);
  });

  it('takes a title from its caller in place of the default', () => {
    const el = mount({ disabled: true, title: 'Sorted by priority' });
    expect(el.getAttribute('title')).toBe('Sorted by priority');
  });

  it('shows its text, and hides it with iconOnly', () => {
    expect(mount().querySelector('.selection-bar-action-text').textContent).toBe('Move to sprint');
    app.unmount();
    const el = mount({ iconOnly: true });
    expect(el.querySelector('.selection-bar-action-text')).toBeNull();
    expect(el.classList.contains('selection-bar-action-icon-only')).toBe(true);
  });

  it('has no icon-only class by default', () => {
    expect(mount().classList.contains('selection-bar-action-icon-only')).toBe(false);
  });

  it('passes aria-haspopup and aria-expanded to the button', () => {
    const el = mount({ 'aria-haspopup': 'menu', 'aria-expanded': 'true' });
    expect(el.getAttribute('aria-haspopup')).toBe('menu');
    expect(el.getAttribute('aria-expanded')).toBe('true');
  });

  it('draws the icon and trailing slots', () => {
    const el = mount({}, { icon: () => h('svg', { id: 'icon' }), trailing: () => h('svg', { id: 'chevron' }) });
    expect(el.querySelector('#icon')).not.toBeNull();
    expect(el.querySelector('.selection-bar-action-trailing #chevron')).not.toBeNull();
  });
});
