// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import RadioOption from '@/components/controls/RadioOption.vue';

let app;
const root = document.body.appendChild(document.createElement('div'));

// Mounts one option with the props and the label text, and returns its input.
function render(props) {
  app = createApp({
    render: () => h(RadioOption, { name: 'choice', value: 'a', ...props }, { default: () => 'Choice A' }),
  });
  app.mount(root);
  return root.querySelector('input[type="radio"]');
}

afterEach(() => app?.unmount());

describe('RadioOption', () => {
  it('shows its hint under the label and describes the radio with it', () => {
    const input = render({ hint: 'Used when nothing else applies.' });
    const hint = document.getElementById(input.getAttribute('aria-describedby'));
    expect(hint).toBe(root.querySelector('.radio-hint'));
    expect(hint.tagName).toBe('P');
    expect(hint.classList.contains('field-hint')).toBe(true);
    expect(hint.textContent.trim()).toBe('Used when nothing else applies.');
  });

  it('has no hint and no description without a hint', () => {
    const input = render({});
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(root.querySelector('.radio-hint')).toBeNull();
  });
});
