// Gesso's label tints; a label outside them takes one of its own by a stable hash of the name.
const LABEL_CLASSES = ['editor', 'bug', 'models', 'ux', 'infra'];

const labelClass = (name) => {
  if (LABEL_CLASSES.includes(name)) return name;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return LABEL_CLASSES[h % LABEL_CLASSES.length];
};

/**
 * Provides the tint class of a label. Gesso has a tint for a few label names; a label outside them takes one of its own
 * by a stable hash of the name.
 *
 * @returns {{
 *   labelClass: (name: string) => string,
 * }} The function that returns the tint class of a label name.
 */
export const useLabels = () => {
  return { labelClass };
};
