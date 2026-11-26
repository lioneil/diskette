// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import CountStat from '@/components/board/CountStat.vue';

let app;
let root;

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('CountStat', () => {
  it('takes the aria-label attribute as its tooltip and its hidden text', () => {
    root = document.createElement('div');
    document.body.append(root);
    app = createApp({ render: () => h(CountStat, { count: 3, 'aria-label': '3 comments' }) });
    app.mount(root);
    const stat = root.firstElementChild;

    expect(stat.getAttribute('title')).toBe('3 comments');
    expect(stat.textContent).toContain('3 comments');
    expect(stat.hasAttribute('aria-label')).toBe(false);
  });
});
