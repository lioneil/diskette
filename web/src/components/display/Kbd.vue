<script setup>
import { usePlatform } from '@/composables/usePlatform.js';

// A key cap. With mod it shows the platform's command key instead of its slot.
const props = defineProps({
  /** Shows the platform's command key instead of the slot. */
  mod: { type: Boolean, default: false },
  /** Draws a translucent cap that takes the surrounding text color, for use on a filled button. */
  inverse: { type: Boolean, default: false },
  /** Paints the cap in the accent color, for a key a search matched. */
  marked: { type: Boolean, default: false },
});
const { isMac } = usePlatform();
</script>

<template>
  <span :class="['kbd', { 'kbd-inverse': props.inverse, 'kbd-marked': props.marked }]"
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

.kbd-marked {
  color: var(--accent);
  background: var(--accent-soft);
  border-color: var(--accent);
}

.kbd-inverse {
  color: inherit;
  background: rgba(255, 255, 255, 0.18);
  border-color: transparent;
}
</style>
