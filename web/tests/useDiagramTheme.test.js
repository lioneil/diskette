import { describe, expect, it } from 'vitest';
import { useDiagramTheme } from '@/composables/useDiagramTheme.js';

const LIGHT = { primary: '#1848cc', primarySoft: '#e8eeff', text: '#333333', surface: '#ffffff', onAccent: '#ffffff' };
const DARK = { primary: '#6690f5', primarySoft: '#1b2b47', text: '#e8e7e4', surface: '#1d1d1d', onAccent: '#0c1a33' };

// Relative luminance of a #rrggbb colour.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// WCAG contrast ratio between two #rrggbb colours.
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe('useDiagramTheme', () => {
  it('maps the light tokens onto the node, line and text variables', () => {
    const tokens = {
      primary: '#2a5bd7',
      primarySoft: '#eef2fd',
      text: '#3a3a3a',
      surface: '#fbfbfb',
      onAccent: '#ffffff',
    };
    const out = useDiagramTheme(tokens, false);
    const v = out.themeVariables;
    expect(out.theme).toBe('base');
    expect(out.darkMode).toBe(false);
    expect(v.primaryColor).toBe('#eef2fd');
    expect(v.primaryBorderColor).toBe('#2a5bd7');
    expect(v.lineColor).toBe('#2a5bd7');
    expect(v.primaryTextColor).toBe('#3a3a3a');
    expect(v.textColor).toBe('#3a3a3a');
    expect(v.background).toBe('#fbfbfb');
    expect(v.pie1).toBe('#2a5bd7');
  });

  it('accepts shortened hex and rgb tokens as the built CSS and the browser give them', () => {
    const tokens = {
      primary: '#2a5bd7',
      primarySoft: '#eef2fd',
      text: '#333',
      surface: '#fff',
      onAccent: 'rgb(255, 255, 255)',
    };
    const v = useDiagramTheme(tokens, false).themeVariables;
    expect(v.background).toBe('#ffffff');
    expect(v.primaryTextColor).toBe('#333333');
    expect(v.pieSectionTextColor).toBe('#ffffff');
    expect(JSON.stringify(v)).not.toContain('NaN');
  });

  it('ignores the alpha of an rgba token', () => {
    const v = useDiagramTheme({ ...LIGHT, text: 'rgba(51, 51, 51, 0.5)' }, false).themeVariables;
    expect(v.textColor).toBe('#333333');
  });

  it('draws pie slices fully opaque', () => {
    expect(useDiagramTheme(LIGHT, false).themeVariables.pieOpacity).toBe('1');
  });

  it('draws sequence numbers in the on-accent colour at 4.5:1 or better on the primary', () => {
    for (const [tokens, isDark] of [
      [LIGHT, false],
      [DARK, true],
    ]) {
      const v = useDiagramTheme(tokens, isDark).themeVariables;
      expect(v.sequenceNumberColor).toBe(tokens.onAccent);
      expect(contrast(v.sequenceNumberColor, tokens.primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps node text at 4.5:1 or better on the node fill', () => {
    for (const [tokens, isDark] of [
      [LIGHT, false],
      [DARK, true],
    ]) {
      const v = useDiagramTheme(tokens, isDark).themeVariables;
      expect(contrast(v.primaryTextColor, v.primaryColor)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('labels every colour-scale slot with the on-accent colour', () => {
    const v = useDiagramTheme(LIGHT, false).themeVariables;
    for (let i = 0; i <= 11; i++) expect(v[`cScaleLabel${i}`]).toBe(LIGHT.onAccent);
  });

  it('fills gantt tasks from series 1, 6, 2 and 5', () => {
    const v = useDiagramTheme(LIGHT, false).themeVariables;
    expect(v.taskBkgColor).toBe(v.pie1);
    expect(v.activeTaskBkgColor).toBe(v.pie6);
    expect(v.doneTaskBkgColor).toBe(v.pie2);
    expect(v.critBkgColor).toBe(v.pie5);
  });

  it('uses the dark palette and darkMode in the dark theme', () => {
    const out = useDiagramTheme(DARK, true);
    expect(out.darkMode).toBe(true);
    expect(out.themeVariables.pie2).toBe('#00b3a2');
    expect(out.themeVariables.cScale3).toBe('#96e995');
    expect(out.themeVariables.pieSectionTextColor).toBe('#0c1a33');
  });

  it('repeats the six series colours from the seventh', () => {
    const v = useDiagramTheme(LIGHT, false).themeVariables;
    expect(v.pie7).toBe(v.pie1);
    expect(v.pie12).toBe(v.pie6);
    expect(v.cScale6).toBe(v.cScale0);
    const palette = v.xyChart.plotColorPalette.split(',');
    expect(palette).toHaveLength(12);
    expect(palette[0]).toBe(v.pie1);
  });

  it('keeps every series label at 4.5:1 or better', () => {
    for (const [tokens, isDark] of [
      [LIGHT, false],
      [DARK, true],
    ]) {
      const v = useDiagramTheme(tokens, isDark).themeVariables;
      for (let i = 1; i <= 6; i++) {
        expect(contrast(v.pieSectionTextColor, v[`pie${i}`])).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
