// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';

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
    const title = el.querySelector('.modal-header-title');
    expect(title.textContent).toBe('Settings');
    expect(el.querySelector('[role=dialog]').getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('sends class and style to the scrim and other attributes to the dialog', () => {
    const el = mount({
      class: 'settings-modal-scrim',
      style: 'color: red',
      'aria-label': 'Settings',
      'aria-describedby': 'help',
      'data-x': '1',
    });
    const scrim = el.querySelector('.modal-scrim');
    const dialog = el.querySelector('[role=dialog]');
    expect(scrim.classList.contains('settings-modal-scrim')).toBe(true);
    expect(scrim.style.color).toBe('red');
    for (const name of ['aria-label', 'aria-describedby', 'data-x']) {
      expect(scrim.hasAttribute(name)).toBe(false);
      expect(dialog.hasAttribute(name)).toBe(true);
    }
    expect(dialog.classList.contains('settings-modal-scrim')).toBe(false);
  });

  it('takes an aria-label without a title', () => {
    const el = mount({ 'aria-label': 'Command palette' });
    const dialog = el.querySelector('[role=dialog]');
    expect(dialog.getAttribute('aria-label')).toBe('Command palette');
    expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
    expect(el.querySelector('.modal-header')).toBeNull();
  });

  it('adds the content class to the dialog', () => {
    const dialog = mount({ contentClass: ['confirm-dialog-art'] }).querySelector('.modal');
    expect(dialog.classList.contains('confirm-dialog-art')).toBe(true);
  });

  it('limits the width', () => {
    const width = () => host.querySelector('.modal').style.getPropertyValue('--modal-max-width');
    mount({ maxWidth: 440 });
    expect(width()).toBe('440px');
    app.unmount();
    mount({ maxWidth: '440' });
    expect(width()).toBe('440px');
    app.unmount();
    mount({ maxWidth: '30rem' });
    expect(width()).toBe('30rem');
  });

  it('limits the height', () => {
    const height = () => host.querySelector('.modal').style.getPropertyValue('--modal-max-height');
    mount({ maxHeight: 'min(860px, calc(100dvh - 40px))' });
    expect(height()).toBe('min(860px, calc(100dvh - 40px))');
    app.unmount();
    mount({ maxHeight: 860 });
    expect(height()).toBe('860px');
  });

  it('leaves the size properties unset by default', () => {
    const dialog = mount({}).querySelector('.modal');
    expect(dialog.style.getPropertyValue('--modal-max-width')).toBe('');
    expect(dialog.style.getPropertyValue('--modal-max-height')).toBe('');
  });

  it('marks the top location and the sheet', () => {
    const scrim = mount({ location: 'top', sheet: false }).querySelector('.modal-scrim');
    expect(scrim.classList.contains('modal-scrim-top')).toBe(true);
    expect(scrim.classList.contains('modal-scrim-sheet')).toBe(false);
    app.unmount();
    const plain = mount({}).querySelector('.modal-scrim');
    expect(plain.classList.contains('modal-scrim-sheet')).toBe(true);
    expect(plain.classList.contains('modal-scrim-top')).toBe(false);
  });

  it('closes from the header button', () => {
    let closed = 0;
    const el = mount({ title: 'Settings', onClose: () => closed++ });
    el.querySelector('[aria-label=Close]').click();
    expect(closed).toBe(1);
    app.unmount();
    expect(mount({ title: 'Settings', closable: false }).querySelector('[aria-label=Close]')).toBeNull();
  });

  it('shares flush with its parts', () => {
    const slots = { default: () => [h(ModalBody), h(ModalFooter)] };
    const flush = mount({}, slots);
    expect(flush.querySelector('.modal-body').classList.contains('modal-body-flush')).toBe(true);
    expect(flush.querySelector('.modal-footer').classList.contains('modal-footer-flush')).toBe(true);
    app.unmount();
    const plain = mount({ flush: false }, slots);
    expect(plain.querySelector('.modal-body').classList.contains('modal-body-flush')).toBe(false);
    expect(plain.querySelector('.modal-footer').classList.contains('modal-footer-flush')).toBe(false);
  });

  it('aligns the footer to the start', () => {
    const el = mount({}, { default: () => h(ModalFooter, { justify: 'start' }) });
    expect(el.querySelector('.modal-footer').classList.contains('flex-justify-start')).toBe(true);
  });

  it('draws the body as a form', () => {
    const el = mount({}, { default: () => h(ModalBody, { tag: 'form' }) });
    expect(el.querySelector('form.modal-body')).not.toBeNull();
  });
});
