// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SelectButton from '@/components/controls/SelectButton.vue';

let app;
let root;

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('SelectButton', () => {
  it("puts a caller's aria-label on its button", () => {
    root = document.createElement('div');
    document.body.append(root);
    app = createApp({ render: () => h(SelectButton, { value: 'blocks', 'aria-label': 'Kind of link' }) });
    app.mount(root);

    expect(root.querySelector('button').getAttribute('aria-label')).toBe('Kind of link');
  });
});
