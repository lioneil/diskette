// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import html from '../index.html?raw';

const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

const run = () => new Function(script)();

describe('the page head theme script', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('applies a saved retro-light before the app loads', () => {
    localStorage.setItem('diskette.theme', 'retro-light');
    run();
    expect(document.documentElement.dataset.theme).toBe('retro-light');
  });

  it('applies a saved retro-dark before the app loads', () => {
    localStorage.setItem('diskette.theme', 'retro-dark');
    run();
    expect(document.documentElement.dataset.theme).toBe('retro-dark');
  });

  it('still applies a saved dark', () => {
    localStorage.setItem('diskette.theme', 'dark');
    run();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('leaves an unknown value off the page', () => {
    localStorage.setItem('diskette.theme', 'retro-sepia');
    run();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('moves a light value from the old key', () => {
    localStorage.setItem('dk-theme', 'light');
    run();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('diskette.theme')).toBe('light');
    expect(localStorage.getItem('dk-theme')).toBeNull();
  });

  it('ignores a retro value in the old key', () => {
    localStorage.setItem('dk-theme', 'retro-dark');
    run();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem('diskette.theme')).toBeNull();
  });
});
