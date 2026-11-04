<script setup>
import Banner from '@/components/controls/Banner.vue';
import Button from '@/components/controls/Button.vue';
import IconRefreshCw from '@/components/icons/IconRefreshCw.vue';
import IconUnplug from '@/components/icons/IconUnplug.vue';

import { useRetryButton } from '@/composables/useRetryButton.js';

const emit = defineEmits(['retry']);
const { isWorking, retry } = useRetryButton(() => emit('retry'));
</script>

<template>
  <Banner variant="warning" title="Diskette server is offline." point-at="dk-live">
    <template #icon><IconUnplug /></template>
    <template #actions>
      <Button variant="outline" size="x-small" :disabled="isWorking" :aria-busy="isWorking" @click="retry">
        <IconRefreshCw class="s14" :class="{ spin: isWorking }" /> {{ isWorking ? 'Retrying…' : 'Retry now' }}
      </Button>
    </template>
  </Banner>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .dk-banner :deep(.spin) {
    animation: none;
  }
}
</style>
