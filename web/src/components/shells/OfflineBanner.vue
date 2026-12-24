<script setup>
import Banner from '@/components/feedback/Banner.vue';
import Button from '@/components/controls/Button.vue';
import IconRefreshCw from '@/components/icons/IconRefreshCw.vue';
import IconUnplug from '@/components/icons/IconUnplug.vue';

import { useRetryButton } from '@/composables/useRetryButton.js';

/**
 * Events the banner sends to the parent.
 *
 * - `retry` is sent when the retry button is pressed.
 *
 * @type {{(e: 'retry'): void}}
 */
const emit = defineEmits(['retry']);
const { isWorking, retry } = useRetryButton(() => emit('retry'));
</script>

<template>
  <Banner color="error" point-at="live" title="Diskette server is offline.">
    <template #icon><IconUnplug size="large" /></template>
    <template #actions>
      <Button :aria-busy="isWorking" :disabled="isWorking" color="error" size="x-small" @click="retry">
        <IconRefreshCw :class="{ 'offline-banner-retry-icon-spinning': isWorking }" size="small" />
        {{ isWorking ? 'Retrying…' : 'Retry now' }}
      </Button>
    </template>
  </Banner>
</template>

<style scoped>
.offline-banner-retry-icon-spinning {
  animation: spin 0.9s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .offline-banner-retry-icon-spinning {
    animation: none;
  }
}
</style>
