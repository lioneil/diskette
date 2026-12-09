// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import LabelChip from '@/components/ticket/LabelChip.vue';
import { useTheme } from '@/composables/useTheme.js';

let app;
let root;

// Mounts a label chip with the props and returns the element that holds it.
function mount(props) {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(LabelChip, props) });
  app.mount(root);
  return root;
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  useTheme().setTheme('system');
});

describe('LabelChip', () => {
  it('draws its text on the chip', () => {
    expect(mount({ text: 'web' }).textContent).toContain('web');
  });

  it('names its remove button after its text when closable', () => {
    const button = mount({ text: 'web', closable: true }).querySelector('button');

    expect(button.getAttribute('aria-label')).toBe('Remove label web');
  });

  it('draws no stripe class in Light', () => {
    useTheme().setTheme('light');

    expect(mount({ text: 'web' }).querySelector('.chip').classList.contains('label-chip-striped')).toBe(false);
  });

  it('keeps its color attribute in Light and Dark', () => {
    useTheme().setTheme('dark');

    expect(mount({ text: 'bug' }).querySelector('.chip').getAttribute('data-color')).toBe('error');
  });

  it('draws its stripe in a retro theme', () => {
    useTheme().setTheme('retro-light');
    const chip = mount({ text: 'bug' }).querySelector('.chip');

    expect(chip.classList.contains('label-chip-striped')).toBe(true);
    expect(chip.style.getPropertyValue('--label-stripe')).toBe('var(--label-red)');
    expect(chip.style.getPropertyValue('--label-stripe-soft')).toBe('var(--label-red-soft)');
  });

  it('keeps its color attribute in a retro theme', () => {
    useTheme().setTheme('retro-dark');

    expect(mount({ text: 'bug' }).querySelector('.chip').getAttribute('data-color')).toBe('error');
  });

  it('follows a theme change while mounted', async () => {
    useTheme().setTheme('light');
    const chip = mount({ text: 'bug' }).querySelector('.chip');
    useTheme().setTheme('retro-dark');
    await nextTick();

    expect(chip.classList.contains('label-chip-striped')).toBe(true);
  });
});
