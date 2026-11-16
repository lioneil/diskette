import { describe, expect, it } from 'vitest';
import { useFormat } from '@/composables/useFormat.js';

describe('useFormat listed', () => {
  const { listed } = useFormat();

  it.each([
    [undefined, ''],
    [[], ''],
    [['web'], 'label web'],
    [['web', 'cli'], 'labels web and cli'],
    [['web', 'cli', 'docs'], 'labels web, cli, and docs'],
  ])('gives %j as "%s"', (items, phrase) => {
    expect(listed(items, 'label')).toBe(phrase);
  });
});
