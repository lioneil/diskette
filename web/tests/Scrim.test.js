// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Scrim from '@/components/containers/Scrim.vue';

let app;
const host = document.createElement('div');

// Renders the scrim with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(Scrim, props) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Scrim', () => {
  it('renders a div with the scrim class, hidden from assistive technology', () => {
    const el = mount({});
    expect(el.tagName).toBe('DIV');
    expect(el.className).toBe('scrim');
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });

  it('adds scrim-clear when clear is set', () => {
    expect([...mount({ clear: true }).classList]).toEqual(['scrim', 'scrim-clear']);
  });

  it('emits close when clicked', () => {
    const onClose = vi.fn();
    mount({ onClose }).click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('passes a class from the parent through', () => {
    expect([...mount({ class: 'drop-menu-scrim' }).classList]).toEqual(['scrim', 'drop-menu-scrim']);
  });
});
