// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const retroCss = readFileSync(new URL('../src/styles/retro-tokens.css', import.meta.url), 'utf8');
const imagoCss = readFileSync(new URL('../src/styles/imago-tokens.css', import.meta.url), 'utf8');

// The text of the first block that follows selector.
function block(css, selector) {
  const open = css.indexOf('{', css.indexOf(selector));
  return css.slice(open + 1, css.indexOf('}', open));
}

// The custom properties declared in the first block that follows selector, as { name: value }.
function declarations(css, selector) {
  return Object.fromEntries(
    [...block(css, selector).matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
}

const THEMES = {
  'retro-light': 'color-scheme: light',
  'retro-dark': 'color-scheme: dark',
};
const STRIPES = ['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet'];
const READ = [
  'chrome',
  'search-fill',
  'outline-fill',
  'sidebar-border',
  'sidebar-hover',
  'sidebar-active',
  'sprint-progress-fill',
  'priority-label',
  ...['critical', 'high', 'medium', 'low', 'trivial'].map((level) => `priority-${level}`),
  ...['backlog', 'todo', 'in-progress', 'review', 'done'].map((lane) => `lane-${lane}`),
  ...STRIPES.flatMap((stripe) => [`label-${stripe}`, `label-${stripe}-soft`]),
];

describe('the default block', () => {
  it("keeps Light and Dark on today's references", () => {
    expect(declarations(retroCss, ':root {')).toEqual({
      chrome: 'var(--surface)',
      'search-fill': 'var(--bg)',
      'outline-fill': 'transparent',
      'sidebar-border': 'var(--border)',
      'sidebar-hover': 'var(--hover)',
      'sidebar-active': 'var(--accent-soft)',
      'sprint-progress-fill': 'var(--success)',
      'priority-label': 'currentcolor',
      'priority-critical': 'var(--error)',
      'priority-high': 'var(--warning)',
      'priority-medium': 'var(--success)',
      'priority-low': 'var(--info)',
      'priority-trivial': 'var(--secondary)',
      'lane-backlog': 'var(--secondary)',
      'lane-todo': 'var(--info)',
      'lane-in-progress': 'var(--accent)',
      'lane-review': 'var(--warning)',
      'lane-done': 'var(--success)',
    });
  });
});

describe('the retro blocks', () => {
  for (const [theme, scheme] of Object.entries(THEMES)) {
    const selector = `:root[data-theme='${theme}']`;

    it(`${theme} sets every token the dark block of the Gesso copy sets`, () => {
      const set = Object.keys(declarations(retroCss, selector));
      for (const name of Object.keys(declarations(imagoCss, ':root[data-theme="dark"]'))) expect(set).toContain(name);
    });

    it(`${theme} sets every token the components read`, () => {
      const set = Object.keys(declarations(retroCss, selector));
      for (const name of READ) expect(set).toContain(name);
    });

    it(`${theme} sets the color scheme`, () => {
      expect(block(retroCss, selector)).toContain(scheme);
    });
  }
});
