/**
 * Provides the function a props factory uses to take plain default values by prop name. It writes each default a
 * component names over the `default` of the matching shared prop, keeps every other option of that prop, and returns a
 * fresh copy of each prop so no caller shares one.
 *
 * @returns {{ applyDefaults: <P extends object>(props: P, defaults?: object) => P }} The function that returns the
 *   props with the defaults applied.
 */
export const usePropDefaults = () => {
  /**
   * Returns a copy of the props with each named default written over its prop's `default`.
   *
   * @template {object} P
   * @param {P} props - The shared props of a factory.
   * @param {object} [defaults] - The default each prop gets, by prop name.
   * @returns {P} A fresh copy of the props with the defaults applied.
   */
  const applyDefaults = (props, defaults = {}) =>
    /** @type {P} */ (
      Object.fromEntries(
        Object.entries(props).map(([key, prop]) => [
          key,
          Object.hasOwn(defaults, key) ? { ...prop, default: defaults[key] } : { ...prop },
        ]),
      )
    );
  return { applyDefaults };
};
