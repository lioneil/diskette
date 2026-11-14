<script setup>
import Block from '@/components/containers/Block.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

/**
 * The line under the toolbar that says why rows cannot be dragged within a group while the sort is not the planning
 * order. A viewer who cannot write sees nothing, since no row of theirs can be dragged.
 */

const { canWrite } = useMeta();
const { canReorder, sortName } = usePlanningView();
</script>

<template>
  <Block v-if="!canReorder && canWrite" tag="p" class="planning-sorted-note">
    Sorted by <strong>{{ sortName }}</strong
    >. Drag a row onto another group to move it.
  </Block>
</template>

<style scoped>
.planning-sorted-note {
  margin: 0 0 12px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}

.planning-sorted-note strong {
  font-weight: 600;
  color: var(--text);
}
</style>
