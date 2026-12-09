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

  it('reads retro-light from the current key', async () => {
    localStorage.setItem('diskette.theme', 'retro-light');
    const { theme } = await load();
    expect(theme.value).toBe('retro-light');
    expect(document.documentElement.dataset.theme).toBe('retro-light');
  });

  it('reads retro-dark from the current key', async () => {
    localStorage.setItem('diskette.theme', 'retro-dark');
    const { theme } = await load();
    expect(theme.value).toBe('retro-dark');
    expect(document.documentElement.dataset.theme).toBe('retro-dark');
  });

  it('falls back to the system for an unknown value in the current key', async () => {
    localStorage.setItem('diskette.theme', 'retro-sepia');
    const { theme } = await load();
    expect(theme.value).toBe('system');
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('ignores a retro value in the old key', async () => {
    localStorage.setItem('dk-theme', 'retro-dark');
    const { theme } = await load();
    expect(theme.value).toBe('system');
    expect(localStorage.getItem('diskette.theme')).toBeNull();
  });
});

describe('setTheme', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('applies and saves a retro choice', async () => {
    const { setTheme } = await load();
    setTheme('retro-dark');
    expect(localStorage.getItem('diskette.theme')).toBe('retro-dark');
    expect(document.documentElement.dataset.theme).toBe('retro-dark');
  });

  it('removes the saved value and the attribute for the system choice', async () => {
    const { setTheme } = await load();
    setTheme('retro-light');
    setTheme('system');
    expect(localStorage.getItem('diskette.theme')).toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('reports isRetro for the retro themes only', async () => {
    const { setTheme, isRetro } = await load();
    for (const t of ['retro-light', 'retro-dark']) {
      setTheme(t);
      expect(isRetro.value).toBe(true);
    }
    for (const t of ['system', 'light', 'dark']) {
      setTheme(t);
      expect(isRetro.value).toBe(false);
    }
  });
});
