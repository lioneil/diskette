// The color of each named label; a label outside them takes one of these colors by a stable hash of the name.
const LABEL_COLORS = { editor: 'primary', bug: 'error', models: 'success', ux: 'info', infra: 'warning' };
const COLORS = Object.values(LABEL_COLORS);

const labelColor = (name) => {
  if (Object.hasOwn(LABEL_COLORS, name)) return LABEL_COLORS[name];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
};

/**
 * Provides the color of a label. A few label names have a color of their own; a label outside them takes one of those
 * colors by a stable hash of the name.
 *
 * @returns {{
 *   labelColor: (name: string) => 'primary' | 'error' | 'success' | 'info' | 'warning',
 * }} The function that returns the color of a label name.
 */
export const useLabels = () => {
  return { labelColor };
};
