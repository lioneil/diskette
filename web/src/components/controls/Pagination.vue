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

const { slots, isPhone, goTo } = usePagination(props, (page) => emit('update:modelValue', page));
</script>

<template>
  <Flex tag="nav" align="center" gap="x-small" aria-label="Pagination" class="pagination">
    <Button
      variant="ghost"
      :size="isPhone ? 'large' : 'small'"
      icon
      aria-label="Previous page"
      :disabled="props.modelValue <= 1"
      @click="goTo(props.modelValue - 1)"
    >
      <IconChevronLeft />
    </Button>
    <Block v-if="isPhone" tag="span" class="pagination-status">Page {{ props.modelValue }} of {{ props.length }}</Block>
    <template v-else>
      <template v-for="(slot, i) in slots" :key="typeof slot === 'number' ? slot : slot + i">
        <Flex
          v-if="typeof slot === 'string'"
          inline
          tag="span"
          align="center"
          justify="center"
          gap="none"
          class="pagination-gap"
          aria-hidden="true"
          >…</Flex
        >
        <Button
          v-else
          size="small"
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
      :size="isPhone ? 'large' : 'small'"
      icon
      aria-label="Next page"
      :disabled="props.modelValue >= props.length"
      @click="goTo(props.modelValue + 1)"
    >
      <IconChevronRight />
    </Button>
  </Flex>
</template>

<style scoped>
.pagination {
  font-variant-numeric: tabular-nums;
}
.pagination-gap {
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
}
</style>
