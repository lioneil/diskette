<script setup>
import Block from '@/components/containers/Block.vue';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';

/**
 * How many of a group's tickets match the Planning filter, such as "3 of 10 match", for the sub line of the group's
 * heading. It shows nothing while the filter is empty or for a group with no tickets.
 */
defineProps({
  /** The group, a sprint or the backlog. */
  group: { type: /** @type {import('vue').PropType<{ code: string }>} */ (Object), required: true },
});

const { isFiltering, matchText } = usePlanningFilter();
</script>

<template>
  <Block v-if="isFiltering && matchText(group)" tag="span" class="planning-match">{{ matchText(group) }}</Block>
</template>

<style scoped>
.planning-match::before {
  content: '\00b7';
  margin-right: 8px;
}

/* On a phone the count takes its own line under the tally */
@media (max-width: 760px) {
  .planning-match {
    flex: 1 1 100%;
  }
  .planning-match::before {
    display: none;
  }
}
</style>
