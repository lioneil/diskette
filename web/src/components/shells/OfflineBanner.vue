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
  <Banner variant="warning" title="Diskette server is offline." point-at="dk-live">
    <template #icon><IconUnplug size="large" /></template>
    <template #actions>
      <Button variant="outline" size="x-small" :disabled="isWorking" :aria-busy="isWorking" @click="retry">
        <IconRefreshCw class="offline-banner-retry-icon" :class="{ 'offline-banner-retry-icon-spinning': isWorking }" />
        {{ isWorking ? 'Retrying…' : 'Retry now' }}
      </Button>
    </template>
  </Banner>
</template>

<style scoped>
.offline-banner-retry-icon {
  font-size: 14px;
}
.offline-banner-retry-icon-spinning {
  animation: spin 0.9s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .offline-banner-retry-icon-spinning {
    animation: none;
  }
}
</style>
