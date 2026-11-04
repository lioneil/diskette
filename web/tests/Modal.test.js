// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Modal from '@/components/controls/Modal.vue';

let app;
const host = document.createElement('div');

// Renders the modal with the props and slots into the host, and returns the host.
function mount(props, slots) {
  app = createApp({ render: () => h(Modal, props, slots) });
  app.mount(host);
  return host;
}

afterEach(() => app?.unmount());

describe('Modal', () => {
  it('labels the dialog by its title', () => {
    const el = mount({ title: 'Settings' });
    const dialog = el.querySelector('.dialog[role=dialog]');
    expect(dialog.getAttribute('aria-labelledby')).toBe(el.querySelector('h2').id);
  });

  it('sends class to the backdrop and other attributes to the dialog', () => {
    const el = mount({ class: 'dk-settings', 'aria-describedby': 'msg', 'data-x': '1' });
    const backdrop = el.querySelector('.backdrop');
    const dialog = el.querySelector('.dialog');
    expect(backdrop.classList.contains('dk-settings')).toBe(true);
    expect(dialog.getAttribute('aria-describedby')).toBe('msg');
    expect(dialog.getAttribute('data-x')).toBe('1');
    expect(backdrop.hasAttribute('aria-describedby')).toBe(false);
    expect(backdrop.hasAttribute('data-x')).toBe(false);
    expect(dialog.classList.contains('dk-settings')).toBe(false);
  });

  it('adds contentClass to the dialog', () => {
    const dialog = mount({ contentClass: ['flush', 'palette'] }).querySelector('.dialog');
    expect(dialog.classList.contains('flush')).toBe(true);
    expect(dialog.classList.contains('palette')).toBe(true);
  });

  it('sets the max width from a number', () => {
    const dialog = mount({ maxWidth: 440 }).querySelector('.dialog');
    expect(dialog.style.getPropertyValue('--dialog-max-width')).toBe('440px');
  });

  it('sets the max width from a CSS length', () => {
    const dialog = mount({ maxWidth: '30rem' }).querySelector('.dialog');
    expect(dialog.style.getPropertyValue('--dialog-max-width')).toBe('30rem');
  });

  it('reads a unitless string max width as pixels', () => {
    const dialog = mount({ maxWidth: '440' }).querySelector('.dialog');
    expect(dialog.style.getPropertyValue('--dialog-max-width')).toBe('440px');
  });

  it('sends style to the backdrop', () => {
    const el = mount({ style: { zIndex: '7' } });
    expect(el.querySelector('.backdrop').style.zIndex).toBe('7');
    expect(el.querySelector('.dialog').style.zIndex).toBe('');
  });

  it('leaves the max width unset by default', () => {
    const dialog = mount({}).querySelector('.dialog');
    expect(dialog.style.getPropertyValue('--dialog-max-width')).toBe('');
  });

  it('is a sheet unless told otherwise', () => {
    expect(mount({}).querySelector('.backdrop').classList.contains('dk-sheet')).toBe(true);
    app.unmount();
    expect(mount({ sheet: false }).querySelector('.backdrop').classList.contains('dk-sheet')).toBe(false);
  });

  it('emits close from the close button', () => {
    let closed = 0;
    const el = mount({ onClose: () => closed++ });
    el.querySelector('button[aria-label=Close]').click();
    expect(closed).toBe(1);
  });
});
