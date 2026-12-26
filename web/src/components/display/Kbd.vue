<script setup>
import { usePlatform } from '@/composables/usePlatform.js';
import { makeColorProps } from '@/props/makeColorProps.js';

// A key cap. With mod it shows the platform's command key instead of its slot.
const props = defineProps({
  ...makeColorProps(),
  /** Shows the platform's command key instead of the slot. */
  mod: { type: Boolean, default: false },
  /** Draws a translucent cap that takes the surrounding text color, for use on a filled button. */
  inverse: { type: Boolean, default: false },
});
const { isMac } = usePlatform();
</script>

<template>
  <span :class="['kbd', { 'kbd-inverse': props.inverse }]" :data-color="props.color"
    ><template v-if="mod">{{ isMac ? '⌘' : 'Ctrl' }}</template
    ><slot v-else
  /></span>
</template>

<style scoped>
.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  color: var(--text);
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-bottom-width: 2px;
  border-radius: var(--radius-xs);
}

.kbd:not([data-color='default']) {
  color: var(--color);
  background: var(--color-tint);
  border-color: var(--color);
}

.kbd-inverse {
  color: inherit;
  background: rgba(255, 255, 255, 0.18);
  border-color: transparent;
}
</style>
