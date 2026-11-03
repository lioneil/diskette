import { ref } from 'vue';

// A flag that starts off and flips with toggle.
export const useToggle = () => {
  const isOn = ref(false);
  const toggle = () => {
    isOn.value = !isOn.value;
  };
  return { isOn, toggle };
};
