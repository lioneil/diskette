// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';

let app;
let root;

// Mounts a fresh trigger on a wide screen, so its key cap renders.
async function mount() {
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  const CommandPaletteTrigger = (await import('@/components/command/CommandPaletteTrigger.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(CommandPaletteTrigger) });
  app.mount(root);
  await nextTick();
}

// The text a screen reader reads from the button: its content, with aria-hidden subtrees skipped.
function accessibleName(button) {
  const pieces = [];
  const walk = (node) => {
    if (node.nodeType === 3) {
      pieces.push(node.textContent);
    } else if (node.nodeType === 1 && node.getAttribute('aria-hidden') !== 'true') {
      node.childNodes.forEach(walk);
      pieces.push(' ');
    }
  };
  walk(button);
  return pieces.join(' ').replace(/\s+/g, ' ').trim();
}

describe('CommandPaletteTrigger', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('is named Search diskette and names its shortcuts', async () => {
    await mount();
    const button = root.querySelector('.command-palette-trigger');
    expect(root.querySelector('kbd, .kbd')).not.toBeNull();
    expect(accessibleName(button)).toBe('Search diskette');
    expect(button.getAttribute('aria-keyshortcuts')).toBe('Control+P Meta+P');
  });

  it('draws its surface on the search fill', async () => {
    await mount();
    expect(root.querySelector('.command-palette-trigger-surface').classList.contains('sheet-bg-color-search')).toBe(
      true,
    );
  });
});
