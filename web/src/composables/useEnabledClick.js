import { toValue } from 'vue';

/**
 * Provides a click handler that emits `click` only while a control is enabled, for a control that stays focusable and
 * keeps its tooltip while disabled.
 *
 * @param {import('vue').MaybeRefOrGetter<boolean>} disabled - Whether the control is disabled.
 * @param {(event: MouseEvent) => void} send - The function that sends the click on, such as one that emits `click`.
 * @returns {{ onClick: (event: MouseEvent) => void }} The click handler.
 */
export const useEnabledClick = (disabled, send) => {
  const onClick = (event) => {
    if (!toValue(disabled)) send(event);
  };

  return { onClick };
};
