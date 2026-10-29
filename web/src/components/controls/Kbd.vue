<script setup>
import { usePlatform } from '@/composables/usePlatform.js';

// A key cap. With mod it shows the platform's command key instead of its slot.
defineProps({ mod: { type: Boolean, default: false } });
const { isMac } = usePlatform();
</script>

<template>
  <span class="kbd"
    ><template v-if="mod">{{ isMac ? '⌘' : 'Ctrl' }}</template
    ><slot v-else
  /></span>
</template>
