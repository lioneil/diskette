// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Markdown from '@/components/document/Markdown.vue';
import { useTheme } from '@/composables/useTheme.js';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(async () => ({ svg: '<svg></svg>' })),
  },
}));

const { default: mermaid } = await import('mermaid');

const DIAGRAM = '```mermaid\nflowchart LR\n  A --> B\n```\n';
const TOKENS = {
  '--primary': '#2a5bd7',
  '--primary-soft': '#eef2fd',
  '--text': '#3a3a3a',
  '--surface': '#fbfbfb',
  '--on-accent': '#ffffff',
};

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

beforeEach(() => {
  mermaid.initialize.mockClear();
  mermaid.render.mockClear();
  for (const [name, value] of Object.entries(TOKENS)) document.documentElement.style.setProperty(name, value);
});

afterEach(() => {
  app?.unmount();
  app = null;
  useTheme().setTheme('system');
  for (const name of Object.keys(TOKENS)) document.documentElement.style.removeProperty(name);
});

describe('useMarkdown', () => {
  it('wraps each rendered table in a scrolling markdown-table element', async () => {
    const el = await render('intro\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\ntext\n\n| c | d |\n| - | - |\n| 3 | 4 |\n');
    const wrappers = el.querySelectorAll('.markdown-table');
    expect(wrappers).toHaveLength(2);
    for (const wrapper of wrappers) expect(wrapper.firstElementChild.tagName).toBe('TABLE');
    expect(el.querySelectorAll('table')).toHaveLength(2);
  });

  it("draws diagrams with the board's colours", async () => {
    await render(DIAGRAM);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalled());
    const options = mermaid.initialize.mock.lastCall[0];
    expect(options.theme).toBe('base');
    expect(options.themeVariables.primaryColor).toBe('#eef2fd');
    expect(options.securityLevel).toBe('strict');
    expect(options.layout).toBe('dagre');
  });

  it('redraws the diagrams when the theme changes', async () => {
    await render(DIAGRAM);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
    useTheme().setTheme('dark');
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(2));
    expect(mermaid.initialize.mock.lastCall[0].darkMode).toBe(true);
  });

  it('stops redrawing after it unmounts', async () => {
    await render(DIAGRAM);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
    app.unmount();
    app = null;
    useTheme().setTheme('dark');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(mermaid.render).toHaveBeenCalledTimes(1);
  });
});
