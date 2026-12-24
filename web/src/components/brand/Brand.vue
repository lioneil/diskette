<script setup>
import Flex from '@/components/containers/Flex.vue';
import TicketKeyBadge from '@/components/feedback/TicketKeyBadge.vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The project's name and its ticket key as a link to the board. It renders nothing until the project's details have loaded, and it is hidden at
 * phone width.
 */

const { meta } = useMeta();
</script>

<template>
  <router-link v-if="meta" :aria-label="`${meta.name} board, key ${meta.key}`" class="brand" to="/board">
    <Flex align="center" gap="small" tag="span">
      <strong class="brand-name">{{ meta.name }}</strong>
      <TicketKeyBadge :text="meta.key" />
    </Flex>
  </router-link>
</template>

<style scoped>
.brand {
  margin-left: 6px;
  color: var(--heading);
  text-decoration: none;
  min-width: 0;
}

.brand-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  letter-spacing: -0.01em;
}

@media (max-width: 760px) {
  .brand {
    display: none;
  }
}
</style>
