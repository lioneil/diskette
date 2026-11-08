// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it } from 'vitest';
import Markdown from '@/components/document/Markdown.vue';

let app;
const host = document.createElement('div');

// Renders the Markdown text through the component into the host and returns its root element.
async function render(source) {
  app = createApp({ render: () => h(Markdown, { source }) });
  app.use(createRouter({ history: createMemoryHistory(), routes: [] }));
  app.mount(host);
  await nextTick();
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('useMarkdown', () => {
  it('wraps each rendered table in a scrolling markdown-table element', async () => {
    const el = await render('intro\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\ntext\n\n| c | d |\n| - | - |\n| 3 | 4 |\n');
    const wrappers = el.querySelectorAll('.markdown-table');
    expect(wrappers).toHaveLength(2);
    for (const wrapper of wrappers) expect(wrapper.firstElementChild.tagName).toBe('TABLE');
    expect(el.querySelectorAll('table')).toHaveLength(2);
  });
});
