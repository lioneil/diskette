import { toValue } from 'vue';

/**
 * Provides a click handler that emits `click` only while a control is enabled, for a control that stays focusable and
 * keeps its tooltip while disabled.
 *
 * @param {import('vue').MaybeRefOrGetter<boolean>} disabled - Whether the control is disabled.
 * @param {(e: 'click', event: MouseEvent) => void} emit - The emit function of the component.
 * @returns {{ onClick: (event: MouseEvent) => void }} The click handler.
 */
export const useEnabledClick = (disabled, emit) => {
  const onClick = (event) => {
    if (!toValue(disabled)) emit('click', event);
  };

  return { onClick };
};
