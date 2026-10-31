// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return (await import('@/composables/useTheme.js')).useTheme();
}

describe('the saved theme', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('is read from the current key', async () => {
    localStorage.setItem('diskette.theme', 'dark');
    const { theme } = await load();
    expect(theme.value).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('moves from the old key to the current one', async () => {
    localStorage.setItem('dk-theme', 'light');
    const { theme } = await load();
    expect(theme.value).toBe('light');
    expect(localStorage.getItem('diskette.theme')).toBe('light');
    expect(localStorage.getItem('dk-theme')).toBeNull();
  });

  it('prefers the current key over the old one', async () => {
    localStorage.setItem('diskette.theme', 'dark');
    localStorage.setItem('dk-theme', 'light');
    const { theme } = await load();
    expect(theme.value).toBe('dark');
  });

  it('follows the system when nothing valid is saved', async () => {
    localStorage.setItem('dk-theme', 'purple');
    const { theme } = await load();
    expect(theme.value).toBe('system');
    expect(localStorage.getItem('diskette.theme')).toBeNull();
  });
});
