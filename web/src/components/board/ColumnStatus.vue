<script setup>
import Flex from '@/components/containers/Flex.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';

/** A column's status dot followed by its title. The text takes its size and color from where it is placed. */
const props = defineProps({
  /** The column's name. */
  column: { type: String, required: true },
});

const { columnDot, columnTitle } = useBoard();
</script>

<template>
  <Flex align="center" gap="small" inline tag="span">
    <StatusDot :bg-color="columnDot(props.column)" />
    {{ columnTitle(props.column) }}
  </Flex>
</template>
