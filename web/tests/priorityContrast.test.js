import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/imago-tokens.css', import.meta.url), 'utf8');

// The hex custom properties declared in the first block that follows selector.
function tokens(selector) {
  const open = css.indexOf('{', css.indexOf(selector));
  const body = css.slice(open + 1, css.indexOf('}', open));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]]));
}

const THEMES = {
  light: tokens(':root {'),
  dark: tokens(':root[data-theme="dark"]'),
  'dark by the system setting': tokens(':root:not([data-theme="light"])'),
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
