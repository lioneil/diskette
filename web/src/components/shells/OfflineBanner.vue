<script setup>
import Button from '@/components/controls/Button.vue';
import IconRefreshCw from '@/components/icons/IconRefreshCw.vue';
import IconUnplug from '@/components/icons/IconUnplug.vue';

import { useRetryButton } from '@/composables/useRetryButton.js';

const emit = defineEmits(['retry']);
const { working, retry } = useRetryButton(() => emit('retry'));
</script>

<template>
  <div class="callout warning dk-banner" role="alert">
    <IconUnplug />
    <span class="callout-title">Diskette server is offline.</span>
    <span class="callout-actions">
      <Button variant="outline" size="xs" :disabled="working" :aria-busy="working" @click="retry">
        <IconRefreshCw class="s14" :class="{ spin: working }" /> {{ working ? 'Retrying…' : 'Retry now' }}
      </Button>
    </span>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .dk-banner :deep(.spin) {
    animation: none;
  }
}
</style>
