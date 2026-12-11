<script setup>
import Flex from '@/components/containers/Flex.vue';
import TicketKeyBadge from '@/components/feedback/TicketKeyBadge.vue';
import IllustrationDiskette from '@/components/illustrations/IllustrationDiskette.vue';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The Diskette mark, the project's name and its ticket key as a link to the board. It renders nothing until the project's details have loaded, and it is hidden at
 * phone width.
 */

const { meta } = useMeta();
</script>

<template>
  <router-link v-if="meta" class="brand" to="/board" :aria-label="`${meta.name} board, key ${meta.key}`">
    <Flex tag="span" align="center" gap="small">
      <IllustrationDiskette class="brand-mark" />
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

.brand-mark {
  width: 22px;
  height: 22px;
  --illustration-ink: var(--brand-ink);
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
