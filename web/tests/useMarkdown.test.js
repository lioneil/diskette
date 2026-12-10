// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Markdown from '@/components/document/Markdown.vue';
import { useTheme } from '@/composables/useTheme.js';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    parse: vi.fn(async () => ({ diagramType: 'flowchart-v2' })),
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
  mermaid.parse.mockClear();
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

  it('draws diagrams for a dark ground under retro-dark', async () => {
    useTheme().setTheme('retro-dark');
    await render(DIAGRAM);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalled());
    expect(mermaid.initialize.mock.lastCall[0].darkMode).toBe(true);
  });

  it('draws diagrams for a light ground under retro-light on a computer set to dark', async () => {
    const real = window.matchMedia;
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    try {
      useTheme().setTheme('retro-light');
      await render(DIAGRAM);
      await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalled());
      expect(mermaid.initialize.mock.lastCall[0].darkMode).toBe(false);
    } finally {
      window.matchMedia = real;
    }
  });

  it('redraws the diagrams when the theme changes to retro-dark', async () => {
    await render(DIAGRAM);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
    useTheme().setTheme('retro-dark');
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(2));
    expect(mermaid.initialize.mock.lastCall[0].darkMode).toBe(true);
  });

  it('resolves a named colour token to a concrete colour before theming', async () => {
    document.documentElement.style.setProperty('--text', 'red');
    // happy-dom does not resolve named colours, so a probe's computed color is stood in for the browser's.
    const real = window.getComputedStyle.bind(window);
    const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      if (el === document.documentElement) return real(el);
      return { color: el.style.color === 'red' ? 'rgb(255, 0, 0)' : real(el).color };
    });
    await render(DIAGRAM);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalled());
    expect(mermaid.initialize.mock.lastCall[0].themeVariables.textColor).toBe('#ff0000');
    expect(document.body.children).toHaveLength(0);
    spy.mockRestore();
  });

  it("leaves a diagram that selects its own theme out of the board's colours", async () => {
    const calls = [];
    mermaid.initialize.mockImplementation((options) => calls.push(['initialize', options]));
    mermaid.render.mockImplementation(async (id, text) => {
      calls.push(['render', text]);
      return { svg: '<svg></svg>' };
    });
    mermaid.parse.mockImplementation(async (text) => (text.includes('forest') ? { config: { theme: 'forest' } } : {}));
    await render(`\`\`\`mermaid\n%%{init: {'theme': 'forest'}}%%\nflowchart LR\n  A --> B\n\`\`\`\n\n${DIAGRAM}`);
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(2));
    const [first, second, third, fourth] = calls;
    expect(first[0]).toBe('initialize');
    expect(first[1].themeVariables).toBeUndefined();
    expect(first[1].theme).toBeUndefined();
    expect(first[1].securityLevel).toBe('strict');
    expect(second[0]).toBe('render');
    expect(second[1]).toContain('forest');
    expect(third[0]).toBe('initialize');
    expect(third[1].themeVariables.primaryColor).toBe('#eef2fd');
    expect(fourth[0]).toBe('render');
    mermaid.initialize.mockReset();
    mermaid.render.mockReset();
    mermaid.parse.mockReset();
    mermaid.render.mockImplementation(async () => ({ svg: '<svg></svg>' }));
    mermaid.parse.mockImplementation(async () => ({ diagramType: 'flowchart-v2' }));
  });

  describe('when the system theme changes', () => {
    let scheme;
    let original;

    beforeEach(() => {
      original = window.matchMedia;
      scheme = Object.assign(new EventTarget(), { matches: false });
      window.matchMedia = () => scheme;
    });

    afterEach(() => {
      window.matchMedia = original;
    });

    it('redraws while the board follows the system theme', async () => {
      await render(DIAGRAM);
      await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
      scheme.dispatchEvent(new Event('change'));
      await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(2));
    });

    it('does not redraw while the board has its own theme', async () => {
      useTheme().setTheme('light');
      await render(DIAGRAM);
      await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
      scheme.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(mermaid.render).toHaveBeenCalledTimes(1);
    });

    it('does not redraw after it unmounts', async () => {
      await render(DIAGRAM);
      await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
      app.unmount();
      app = null;
      scheme.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(mermaid.render).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the rendered elements of a view with no diagram when the theme changes', async () => {
    const el = await render('# Title\n\nsome text\n');
    const before = [...el.children];
    useTheme().setTheme('dark');
    await nextTick();
    await nextTick();
    expect([...el.children]).toHaveLength(before.length);
    before.forEach((child, i) => expect(el.children[i]).toBe(child));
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
