/**
 * Provides the function a props factory uses to take plain default values by prop name. It writes each default a
 * component names over the `default` of the matching shared prop, keeps every other option of that prop, and returns a
 * fresh copy of each prop so no caller shares one.
 *
 * @returns {{ applyDefaults: <P extends object>(props: P, defaults?: object) => P }} The function that returns the
 *   props with the defaults applied.
 */
export const usePropDefaults = () => {
  const applyDefaults = (props, defaults = {}) =>
    Object.fromEntries(
      Object.entries(props).map(([key, prop]) => [
        key,
        Object.hasOwn(defaults, key) ? { ...prop, default: defaults[key] } : { ...prop },
      ]),
    );
  return { applyDefaults };
};
