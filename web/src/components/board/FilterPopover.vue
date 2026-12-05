<script setup>
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import Badge from '@/components/feedback/Badge.vue';
import Flex from '@/components/containers/Flex.vue';
import { useFilterMenu } from '@/composables/useFilterMenu.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';
import { makeSearchableProps } from '@/props/makeSearchableProps.js';

/**
 * One filter menu. The model is the list of chosen values. `disabled` disables the button, and the menu cannot open.
 */
const props = defineProps({
  ...makeDisabledProps(),
  ...makeSearchableProps(),
  /** The menu's name, drawn on its button. */
  text: { type: String, required: true },
  /** The menu's choices, each with a value and a label and, for a priority or a person, the data its glyph needs. */
  options: {
    type: /** @type {import('vue').PropType<{ value: string, label: string, prio?: string, handle?: string, nobody?: boolean, type?: string, pinned?: boolean, resolved?: boolean }[]>} */ (
      Array
    ),
    required: true,
  },
  /** The text the menu shows when it has no choices. */
  noDataText: { type: String, default: undefined },
});
const selection = defineModel({ type: /** @type {import('vue').PropType<string[]>} */ (Array), required: true });

const { items, pick, pickAll } = useFilterMenu(() => props.options, selection);
</script>

<template>
  <DropMenu
    :items="items"
    :no-data-text="noDataText"
    :searchable="searchable"
    :search-aria-label="searchAriaLabel"
    @pick="pick"
    @pick-all="pickAll"
  >
    <template #trigger="{ open, toggle: onToggle }">
      <Button
        size="small"
        :class="['filter-popover-button', { 'filter-popover-button-active': selection.length }]"
        aria-haspopup="menu"
        :aria-expanded="open"
        :disabled="disabled"
        @click="onToggle"
      >
        <Flex tag="span" inline align="center" gap="small">
          {{ text }}
          <Badge v-if="selection.length" color="primary">{{ selection.length }}</Badge>
          <IconChevronDown size="small" />
        </Flex>
      </Button>
    </template>
    <template #type="{ item }"><TypeGlyph :ticket-type="item.type" :disabled="item.resolved" /></template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
</template>

<style scoped>
.filter-popover-button {
  flex-shrink: 0;
}
.filter-popover-button[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
/* The doubled class outranks the button's own color */
.filter-popover-button.filter-popover-button-active {
  color: var(--text);
}

@media (max-width: 760px) {
  .filter-popover-button {
    min-height: 36px;
  }
}
</style>
