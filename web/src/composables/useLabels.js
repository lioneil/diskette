// The type of each named label; a label outside them takes one of these types by a stable hash of the name.
const LABEL_TYPES = { editor: 'primary', bug: 'error', models: 'success', ux: 'info', infra: 'warning' };
const TYPES = Object.values(LABEL_TYPES);

const labelType = (name) => {
  if (Object.hasOwn(LABEL_TYPES, name)) return LABEL_TYPES[name];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return TYPES[h % TYPES.length];
};

/**
 * Provides the type of a label. A few label names have a type of their own; a label outside them takes one of those
 * types by a stable hash of the name.
 *
 * @returns {{
 *   labelType: (name: string) => 'primary' | 'error' | 'success' | 'info' | 'warning',
 * }} The function that returns the type of a label name.
 */
export const useLabels = () => {
  return { labelType };
};
