<script setup>
import { usePlatform } from '@/composables/usePlatform.js';

// A key cap. With mod it shows the platform's command key instead of its slot.
defineProps({
  /** Shows the platform's command key instead of the slot. */
  mod: { type: Boolean, default: false },
  /** `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
});
const { isMac } = usePlatform();
</script>

<template>
  <span :class="['kbd', { 'kbd-small': size === 'small' }]"
    ><template v-if="mod">{{ isMac ? '⌘' : 'Ctrl' }}</template
    ><slot v-else
  /></span>
</template>

<style scoped>
.kbd.kbd-small {
  height: 20px;
  font-size: 11px;
}
</style>
