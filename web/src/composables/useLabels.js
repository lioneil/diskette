import { useTheme } from '@/composables/useTheme.js';

// The color of each named label; a label outside them takes one of these colors by a stable hash of the name.
const LABEL_COLORS = { editor: 'primary', bug: 'error', models: 'success', ux: 'info', infra: 'warning' };
const COLORS = Object.values(LABEL_COLORS);

// The retro themes' stripe of each named label, in the hue family of its color; a label outside them takes one of the
// seven stripes by the same hash.
const STRIPE_LABELS = { editor: 'violet', bug: 'red', models: 'green', ux: 'plum', infra: 'orange' };
const STRIPES = ['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet'];

const { isRetro } = useTheme();

/** The stable 32-bit hash of a label name. */
const hash = (name) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
};

const labelColor = (name) => {
  if (Object.hasOwn(LABEL_COLORS, name)) return LABEL_COLORS[name];
  return COLORS[hash(name) % COLORS.length];
};

/** The retro stripe of a label name, or undefined outside the retro themes. */
const labelStripe = (name) => {
  if (!isRetro.value) return undefined;
  if (Object.hasOwn(STRIPE_LABELS, name)) return STRIPE_LABELS[name];
  return STRIPES[hash(name) % STRIPES.length];
};

/**
 * Provides the color and the stripe of a label. A few label names have a color of their own; a label outside them takes
 * one of those colors by a stable hash of the name. While a retro theme is on, a label also has one of seven stripes,
 * chosen the same way.
 *
 * @returns {{
 *   labelColor: (name: string) => 'primary' | 'error' | 'success' | 'info' | 'warning',
 *   labelStripe: (name: string) => 'green' | 'lime' | 'yellow' | 'orange' | 'red' | 'plum' | 'violet' | undefined,
 * }} The function that returns the color of a label name, and the one that returns its stripe, which is undefined
 *   unless a retro theme is on.
 */
export const useLabels = () => {
  return { labelColor, labelStripe };
};
