import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/imago-tokens.css', import.meta.url), 'utf8');

const retroCss = readFileSync(new URL('../src/styles/retro-tokens.css', import.meta.url), 'utf8');

// The hex custom properties declared in the first block that follows selector.
function tokens(source, selector) {
  const open = source.indexOf('{', source.indexOf(selector));
  const body = source.slice(open + 1, source.indexOf('}', open));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]]));
}

const RETRO = {
  'retro light': tokens(retroCss, ":root[data-theme='retro-light']"),
  'retro dark': tokens(retroCss, ":root[data-theme='retro-dark']"),
};
const THEMES = {
  light: tokens(css, ':root {'),
  dark: tokens(css, ':root[data-theme="dark"]'),
  'dark by the system setting': tokens(css, ':root:not([data-theme="light"])'),
  ...RETRO,
};
const LEVELS = { critical: 'error', high: 'warning', medium: 'success', low: 'info', trivial: 'secondary' };
const SURFACES = ['surface', 'bg', 'surface-2', 'hover'];

// WCAG relative luminance of a #rrggbb color.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio of two #rrggbb colors.
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('the priority colors', () => {
  for (const [theme, values] of Object.entries(THEMES)) {
    for (const [level, token] of Object.entries(LEVELS)) {
      for (const surface of SURFACES) {
        it(`${level} (${token}) reads on ${surface} in the ${theme} theme`, () => {
          const ratio = contrast(values[token], values[surface]);
          expect(ratio, 'as label text').toBeGreaterThanOrEqual(4.5);
          expect(ratio, 'as an icon').toBeGreaterThanOrEqual(3);
        });
      }
    }
  }

  it('reads all five tokens and four surfaces from every block', () => {
    for (const values of Object.values(THEMES)) {
      for (const name of [...Object.values(LEVELS), ...SURFACES]) expect(values[name], name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

const STRIPES = ['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet'];

describe('the retro label colors', () => {
  for (const [theme, values] of Object.entries(RETRO)) {
    for (const stripe of STRIPES) {
      it(`${stripe} reads on its own fill in the ${theme} theme`, () => {
        expect(contrast(values[`label-${stripe}`], values[`label-${stripe}-soft`])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe('the retro text and accent', () => {
  for (const [theme, values] of Object.entries(RETRO)) {
    for (const token of ['text', 'text-dim', 'accent']) {
      for (const surface of SURFACES) {
        it(`${token} reads on ${surface} in the ${theme} theme`, () => {
          expect(contrast(values[token], values[surface])).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
  }
});

describe('the retro priority icons and lane dots', () => {
  const marks = [
    ...['critical', 'high', 'medium', 'low', 'trivial'].map((level) => `priority-${level}`),
    ...['backlog', 'todo', 'in-progress', 'review', 'done'].map((lane) => `lane-${lane}`),
  ];
  for (const [theme, values] of Object.entries(RETRO)) {
    for (const token of marks) {
      for (const surface of SURFACES) {
        it(`${token} reads on ${surface} in the ${theme} theme`, () => {
          expect(contrast(values[token], values[surface])).toBeGreaterThanOrEqual(3);
        });
      }
    }
  }
});

describe('the retro sidebar', () => {
  for (const [theme, values] of Object.entries(RETRO)) {
    it(`text and dim text read on the sidebar and its hover row in the ${theme} theme`, () => {
      for (const token of ['text', 'text-dim']) {
        for (const background of ['sidebar', 'sidebar-hover']) {
          expect(contrast(values[token], values[background]), `${token} on ${background}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
    it(`the accent reads on the selected row in the ${theme} theme`, () => {
      expect(contrast(values.accent, values['sidebar-active'])).toBeGreaterThanOrEqual(4.5);
    });
  }
});
