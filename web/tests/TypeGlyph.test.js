// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';

let app;
const host = document.createElement('div');

// Renders the glyph with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(TypeGlyph, props) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('TypeGlyph', () => {
  it('draws the type color', () => {
    expect(mount({ ticketType: 'epic' }).classList.contains('type-glyph-epic')).toBe(true);
  });

  it('draws the glyph dim when disabled', () => {
    const el = mount({ ticketType: 'epic', disabled: true });
    expect(el.classList.contains('type-glyph-disabled')).toBe(true);
    expect(el.classList.contains('type-glyph-epic')).toBe(false);
  });
});
