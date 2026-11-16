<script setup>
import Block from '@/components/containers/Block.vue';
import { useFormat } from '@/composables/useFormat.js';

/**
 * An epic's progress in words, the same in the Epics card and in the epic's drawer: how many of its tickets and how
 * many of its points are done, with the two done figures in bold, as in "2 of 5 tickets done, 8 of 17 points".
 */
defineProps({
  /** The epic's progress: `done`, `total`, `donePoints` and `totalPoints`, as `useEpicProgress` returns them. */
  progress: { type: Object, required: true },
});

const { count } = useFormat();
</script>

<template>
  <Block tag="span" class="epic-counts">
    <Block tag="span" class="epic-counts-number">{{ progress.done }}</Block>
    of {{ count(progress.total, 'ticket') }} done,
    <Block tag="span" class="epic-counts-number">{{ progress.donePoints }}</Block>
    of {{ count(progress.totalPoints, 'point') }}
  </Block>
</template>

<style scoped>
.epic-counts {
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.epic-counts-number {
  display: inline;
  font-weight: 600;
  color: var(--text);
}
</style>
