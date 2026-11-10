import { describe, expect, it } from 'vitest';
import { useLabels } from '@/composables/useLabels.js';

describe('useLabels', () => {
  it('gives each label its color', () => {
    const { labelColor } = useLabels();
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
    for (const [name, color] of Object.entries(expected)) expect(labelColor(name)).toBe(color);
  });
});
