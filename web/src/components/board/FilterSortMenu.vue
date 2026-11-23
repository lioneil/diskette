<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import IconSlidersHorizontal from '@/components/icons/IconSlidersHorizontal.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * The phone's one button for a page's filters and sort. Its menu lists each filter with its values in a submenu, then
 * the sort, and Clear filters while any filter has a choice. The parent owns the rows; a pick is passed up.
 */

defineProps({
  ...makeItemsProps({
    /** The key of an item that holds its label. */
    itemTitle: { default: 'label' },
    /** The key of an item that identifies it. */
    itemValue: { default: 'key' },
  }),
  /** The number of filters with a choice, drawn as a badge on the button. */
  count: { type: Number, default: 0 },
  /** Whether the button is disabled and the menu cannot open. */
  disabled: { type: Boolean, default: false },
});

/**
 * Events the control sends to the parent.
 *
 * - `pick` is sent with the row's key when a row is chosen from the open menu.
 *
 * @type {{(e: 'pick', key: string): void}}
 */
const emit = defineEmits(['pick']);
</script>

<template>
  <DropMenu
    :items="items"
    :item-title="itemTitle"
    :item-value="itemValue"
    role="menuitem"
    :keep-open="false"
    @pick="emit('pick', $event)"
  >
    <template #trigger="{ open, toggle }">
      <Button
        size="small"
        class="filter-sort-menu-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        :disabled="disabled"
        @click="toggle"
      >
        <IconSlidersHorizontal size="default" />
        Filter and sort
        <Badge v-if="count" color="primary">{{ count }}</Badge>
      </Button>
    </template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
</template>

<style scoped>
.filter-sort-menu-button {
  flex-shrink: 0;
  min-height: 36px;
}
</style>
