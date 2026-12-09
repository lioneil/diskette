// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { useLabels } from '@/composables/useLabels.js';
import { useTheme } from '@/composables/useTheme.js';

const STRIPES = ['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet'];

afterEach(() => useTheme().setTheme('system'));

describe('useLabels', () => {
  const expected = {
    editor: 'primary',
    bug: 'error',
    models: 'success',
    ux: 'info',
    infra: 'warning',
    web: 'info',
    accessibility: 'warning',
    'Quality of Life': 'error',
    constructor: 'info',
  };

  it('gives each label its color', () => {
    const { labelColor } = useLabels();
    for (const [name, color] of Object.entries(expected)) expect(labelColor(name)).toBe(color);
  });

  it('keeps every label color the same in the retro themes', () => {
    const { labelColor } = useLabels();
    for (const theme of ['retro-light', 'retro-dark']) {
      useTheme().setTheme(theme);
      for (const [name, color] of Object.entries(expected)) expect(labelColor(name)).toBe(color);
    }
  });

  it('gives no stripe outside the retro themes', () => {
    const { labelStripe } = useLabels();
    for (const theme of ['system', 'light', 'dark']) {
      useTheme().setTheme(theme);
      expect(labelStripe('editor')).toBeUndefined();
    }
  });

  it('gives each fixed label its hue family in the retro themes', () => {
    const { labelStripe } = useLabels();
    useTheme().setTheme('retro-light');

    expect(['editor', 'bug', 'models', 'ux', 'infra'].map(labelStripe)).toEqual([
      'violet',
      'red',
      'green',
      'plum',
      'orange',
    ]);
  });

  it('spreads the other labels over all seven stripes', () => {
    const { labelStripe } = useLabels();
    useTheme().setTheme('retro-dark');
    const names = Array.from({ length: 200 }, (_, i) => `label-${i}`);

    expect(new Set(names.map(labelStripe))).toEqual(new Set(STRIPES));
  });

  it('gives the same label the same stripe every time and in both retro themes', () => {
    const { labelStripe } = useLabels();
    useTheme().setTheme('retro-light');
    const first = labelStripe('web');

    expect(labelStripe('web')).toBe(first);
    useTheme().setTheme('retro-dark');
    expect(labelStripe('web')).toBe(first);
  });

  it('gives a label named like an object property a stripe', () => {
    const { labelStripe } = useLabels();
    useTheme().setTheme('retro-light');

    expect(STRIPES).toContain(labelStripe('constructor'));
  });
});
