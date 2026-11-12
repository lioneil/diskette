// Six series colors, fixed per theme. Series 1 is replaced by the primary token; the six repeat from series 7.
const SERIES = {
  light: ['#1848cc', '#006456', '#7f51b1', '#24812a', '#801e61', '#007bab'],
  dark: ['#6690f5', '#00b3a2', '#e5b9ff', '#96e995', '#d372ad', '#4fe4ff'],
};

const SERIES_COUNT = 12;

// A token as six-digit lowercase hex. Accepts three-digit and six-digit hex and rgb() or rgba() (alpha is ignored).
const normalize = (color) => {
  const value = color.trim().toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  if (/^#[0-9a-f]{6}$/.test(value)) return value;
  const fn = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(value);
  if (fn) {
    const channels = fn.slice(1, 4).map((v) => Math.min(255, Math.round(Number(v))));
    return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }
  throw new Error(`Unsupported color: "${color}"`);
};

const toRgb = (hex) => {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
};

// The color a fraction t of the way from a to b.
const mix = (a, b, t) => {
  const [from, to] = [toRgb(a), toRgb(b)];
  const channels = from.map((v, i) => Math.round(v + (to[i] - v) * t));
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/**
 * Maps the board's color tokens onto Mermaid's theme options.
 *
 * @param {{ primary: string, primarySoft: string, text: string, surface: string, onAccent: string }} tokens - The
 *   resolved color tokens, as hex (three or six digits) or rgb() strings.
 * @param {boolean} isDark - Whether the dark theme is in use.
 * @returns {{ theme: 'base', darkMode: boolean, themeVariables: Record<string, unknown> }} The options to pass to
 *   mermaid.initialize.
 */
export const useDiagramTheme = (tokens, isDark) => {
  const [primary, primarySoft, text, surface, onAccent] = [
    tokens.primary,
    tokens.primarySoft,
    tokens.text,
    tokens.surface,
    tokens.onAccent,
  ].map(normalize);
  const palette = [primary, ...SERIES[isDark ? 'dark' : 'light'].slice(1)];
  const series = Array.from({ length: SERIES_COUNT }, (_, i) => palette[i % palette.length]);
  const secondary = mix(primarySoft, surface, 0.5);
  const tertiary = mix(primarySoft, surface, 0.75);

  const themeVariables = {
    darkMode: isDark,
    background: surface,
    primaryColor: primarySoft,
    primaryBorderColor: primary,
    primaryTextColor: text,
    secondaryColor: secondary,
    secondaryBorderColor: primary,
    secondaryTextColor: text,
    tertiaryColor: tertiary,
    tertiaryBorderColor: primary,
    tertiaryTextColor: text,
    lineColor: primary,
    textColor: text,
    mainBkg: primarySoft,
    nodeBorder: primary,
    clusterBkg: tertiary,
    clusterBorder: primary,
    titleColor: text,
    edgeLabelBackground: surface,
    noteBkgColor: secondary,
    noteBorderColor: primary,
    noteTextColor: text,
    actorBkg: primarySoft,
    actorBorder: primary,
    actorTextColor: text,
    actorLineColor: primary,
    signalColor: primary,
    signalTextColor: text,
    labelBoxBkgColor: primarySoft,
    labelBoxBorderColor: primary,
    labelTextColor: text,
    loopTextColor: text,
    activationBkgColor: secondary,
    activationBorderColor: primary,
    sequenceNumberColor: onAccent,
    pieTitleTextColor: text,
    pieLegendTextColor: text,
    pieStrokeColor: surface,
    pieOpacity: '1',
    pieStrokeWidth: '2px',
    pieOuterStrokeColor: surface,
    pieSectionTextColor: onAccent,
    gridColor: mix(primarySoft, primary, 0.3),
    sectionBkgColor: secondary,
    altSectionBkgColor: surface,
    sectionBkgColor2: tertiary,
    taskBkgColor: series[0],
    taskBorderColor: primary,
    taskTextColor: onAccent,
    taskTextLightColor: onAccent,
    taskTextDarkColor: onAccent,
    taskTextOutsideColor: text,
    activeTaskBkgColor: series[5],
    activeTaskBorderColor: primary,
    doneTaskBkgColor: series[1],
    doneTaskBorderColor: primary,
    critBkgColor: series[4],
    critBorderColor: primary,
    todayLineColor: primary,
    // Mermaid splits this one on commas.
    xyChart: { plotColorPalette: series.join(',') },
  };

  series.forEach((color, i) => {
    themeVariables[`pie${i + 1}`] = color;
    themeVariables[`cScale${i}`] = color;
    themeVariables[`cScaleLabel${i}`] = onAccent;
  });

  return { theme: 'base', darkMode: isDark, themeVariables };
};
