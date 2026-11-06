<script setup>
import IconRadioTower from '@/components/icons/IconRadioTower.vue';
import IconUnplug from '@/components/icons/IconUnplug.vue';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useLivePulse } from '@/composables/useLivePulse.js';

const { isConnected } = useLiveUpdates();
const { isRinging } = useLivePulse();
</script>

<template>
  <span
    id="dk-live"
    :class="['live-status', { 'live-status-off': !isConnected, 'live-status-pulse': isRinging }]"
    role="status"
    :aria-label="isConnected ? 'Live' : 'Offline'"
    :title="isConnected ? 'Watching the ticket files for changes' : 'The connection to diskette serve is down'"
  >
    <IconRadioTower v-if="isConnected" />
    <IconUnplug v-else />
  </span>
</template>

<style scoped>
.live-status {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin-right: 4px;
  border-radius: 50%;
  background: var(--success-soft);
  color: var(--success);
  cursor: default;
}
.live-status svg {
  font-size: 16px;
}
.live-status-off {
  background: var(--error-soft);
  color: var(--error);
}
.live-status-pulse {
  animation: dk-pulse 900ms var(--ease-out) 3;
}
.live-status-pulse :deep([data-arc]) {
  animation: dk-arc 900ms var(--ease-out) 3;
}
/* The inner arcs beat on a longer cycle so they drift out of step with the ring. */
.live-status-pulse :deep([data-arc='in']) {
  animation-duration: 1350ms;
}
@keyframes dk-arc {
  0% {
    opacity: 0.15;
  }
  50%,
  100% {
    opacity: 1;
  }
}
@keyframes dk-pulse {
  0% {
    box-shadow: 0 0 0 0 var(--success);
  }
  100% {
    box-shadow: 0 0 0 6px transparent;
  }
}

@media (max-width: 760px) {
  .live-status {
    margin-right: 0;
  }
}
</style>
