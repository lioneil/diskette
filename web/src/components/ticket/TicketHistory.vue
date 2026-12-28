<script setup>
import { computed } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import Button from '@/components/controls/Button.vue';
import Banner from '@/components/feedback/Banner.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import TicketHistoryEntry from './TicketHistoryEntry.vue';
import { useRetryButton } from '@/composables/useRetryButton.js';

// A ticket's history, newest first, with its loading and failed states. A history that starts after the ticket was
// created has a first entry that no command made, and a line under the list says so.
const props = defineProps({
  /** The entries, oldest first; null until they load. */
  entries: {
    type: /** @type {import('vue').PropType<import('@/api/tickets.js').HistoryEntry[] | null>} */ (Array),
    default: null,
  },
  /** The error that left nothing to show. */
  error: {
    type: /** @type {import('vue').PropType<import('@/api/client.js').ApiError | null>} */ (Object),
    default: null,
  },
});

/**
 * - `retry` is sent when Retry is pressed.
 *
 * @type {{
 *   (event: 'retry'): void,
 * }}
 */
const emit = defineEmits(['retry']);

const { isWorking, retry } = useRetryButton(() => emit('retry'));
const newest = computed(() => [...(props.entries ?? [])].reverse());
</script>

<template>
  <!-- aria-disabled keeps the focus on Retry while it works, which the disabled attribute would drop. -->
  <Banner
    v-if="error"
    :body="error.message"
    class="ticket-history-error"
    color="error"
    inset
    title="The history could not be loaded."
  >
    <template #actions>
      <Button :aria-disabled="isWorking" size="small" variant="outline" @click="retry">Retry</Button>
    </template>
  </Banner>
  <SkeletonLines v-else-if="!entries" aria-busy="true" />
  <Flex v-else direction="column" gap="large">
    <List gap="large" tag="ol">
      <TicketHistoryEntry v-for="e in newest" :key="`${e.at} ${e.by}`" :entry="e" />
    </List>
    <EmptyMessage v-if="!entries[0]?.via">Earlier changes were not recorded.</EmptyMessage>
  </Flex>
</template>

<style scoped>
/* A banner is square across a whole surface, and this one is a box among the drawer's content. */
.ticket-history-error {
  border-radius: var(--radius-control);
}
</style>
