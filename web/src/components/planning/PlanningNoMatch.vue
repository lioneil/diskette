<script setup>
import Button from '@/components/controls/Button.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import IconFunnel from '@/components/icons/IconFunnel.vue';
import { usePlanningNoMatch } from '@/composables/usePlanningNoMatch.js';

/**
 * The message above the Planning groups when the search and the filters leave no ticket in any group on the page.
 * The groups stay below it with their headers.
 */

const { shown, clearAll } = usePlanningNoMatch();
</script>

<template>
  <EmptyState
    v-if="shown"
    title="No tickets match"
    text="No ticket in a sprint or the backlog matches the search and filters."
    :icon="IconFunnel"
  >
    <template #actions>
      <Button @click="clearAll">Clear filters</Button>
    </template>
  </EmptyState>
</template>
