<script setup>
import Button from '@/components/controls/Button.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import IconChevronLeft from '@/components/icons/IconChevronLeft.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import { usePagination } from '@/composables/usePagination.js';

/**
 * Page buttons: Previous, the page numbers with an ellipsis for each gap, and Next. On a phone the numbers give way
 * to "Page N of M".
 */
const props = defineProps({
  /** The current page, counted from 1. */
  modelValue: { type: Number, default: 1 },
  /** The number of pages. */
  length: { type: Number, default: 1 },
});

/**
 * `update:modelValue` is sent with the page pressed, or with the page before or after the current one.
 *
 * @type {(e: 'update:modelValue', page: number) => void}
 */
const emit = defineEmits(['update:modelValue']);

const { slots, isPhone } = usePagination(props);

// A press on the current page changes nothing, so it sends nothing.
const goTo = (page) => {
  if (page !== props.modelValue) emit('update:modelValue', page);
};
</script>

<template>
  <Flex tag="nav" align="center" gap="x-small" aria-label="Pagination" class="pagination">
    <Button
      variant="ghost"
      size="small"
      icon
      class="pagination-step"
      aria-label="Previous page"
      :disabled="props.modelValue <= 1"
      @click="emit('update:modelValue', props.modelValue - 1)"
    >
      <IconChevronLeft />
    </Button>
    <Block v-if="isPhone" tag="span" class="pagination-status">Page {{ props.modelValue }} of {{ props.length }}</Block>
    <template v-else>
      <template v-for="(slot, i) in slots" :key="typeof slot === 'number' ? slot : slot + i">
        <Block v-if="typeof slot === 'string'" tag="span" class="pagination-gap" aria-hidden="true">…</Block>
        <Button
          v-else
          size="small"
          class="pagination-page"
          :variant="slot === props.modelValue ? 'solid' : 'ghost'"
          :color="slot === props.modelValue ? 'primary' : 'default'"
          :aria-label="`Page ${slot}`"
          :aria-current="slot === props.modelValue ? 'page' : undefined"
          @click="goTo(slot)"
        >
          {{ slot }}
        </Button>
      </template>
    </template>
    <Button
      variant="ghost"
      size="small"
      icon
      class="pagination-step"
      aria-label="Next page"
      :disabled="props.modelValue >= props.length"
      @click="emit('update:modelValue', props.modelValue + 1)"
    >
      <IconChevronRight />
    </Button>
  </Flex>
</template>

<style scoped>
.pagination-page,
.pagination-step {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border-radius: var(--radius-sm);
  font-size: var(--fs-md);
  font-variant-numeric: tabular-nums;
}
.pagination-gap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  color: var(--text-dim);
}
.pagination-status {
  color: var(--text);
  white-space: nowrap;
}
@media (max-width: 760px) {
  .pagination {
    width: 100%;
    justify-content: space-between;
  }
  .pagination-step {
    min-width: 40px;
    height: 40px;
  }
}
</style>
