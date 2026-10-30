import { ref } from 'vue';

// A flag that starts off and flips with toggle.
export function useToggle() {
  const on = ref(false);
  const toggle = () => {
    on.value = !on.value;
  };
  return { on, toggle };
}
