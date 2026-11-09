import { describe, expect, it } from 'vitest';
import { useLabels } from '@/composables/useLabels.js';

describe('useLabels', () => {
  it('gives each label the type of its color', () => {
    const { labelType } = useLabels();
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
    for (const [name, type] of Object.entries(expected)) expect(labelType(name)).toBe(type);
  });
});
