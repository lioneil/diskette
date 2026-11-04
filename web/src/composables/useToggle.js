import { ref } from 'vue';

/**
 * Provides a flag that starts off and flips with toggle.
 *
 * @returns {{
 *   isOn: import('vue').Ref<boolean>,
 *   toggle: () => void,
 * }} Whether the flag is on, and the function that flips it.
 */
export const useToggle = () => {
  const isOn = ref(false);
  const toggle = () => {
    isOn.value = !isOn.value;
  };
  return { isOn, toggle };
};
