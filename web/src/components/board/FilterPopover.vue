<script setup>
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import Badge from '@/components/feedback/Badge.vue';
import Flex from '@/components/containers/Flex.vue';
import { useFilterMenu } from '@/composables/useFilterMenu.js';

// One filter menu. options are { value, label, prio?, handle?, nobody? }; the selection is a list of values.
const props = defineProps({
  label: { type: String, required: true },
  options: {
    type: /** @type {import('vue').PropType<{ value: string, label: string, prio?: string, handle?: string, nobody?: boolean }[]>} */ (
      Array
    ),
    required: true,
  },
});
const selection = defineModel({ type: /** @type {import('vue').PropType<string[]>} */ (Array), required: true });

const { items, pick } = useFilterMenu(() => props.options, selection);
</script>

<template>
  <DropMenu :items="items" @pick="pick">
    <template #trigger="{ open, toggle: onToggle }">
      <Button
        size="small"
        :class="['dk-fbtn', { on: selection.length }]"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="onToggle"
      >
        <Flex tag="span" inline align="center" gap="small">
          {{ label }}
          <Badge v-if="selection.length" variant="soft">{{ selection.length }}</Badge>
          <IconChevronDown class="filter-popover-chevron" />
        </Flex>
      </Button>
    </template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
</template>

<style scoped>
.dk-fbtn[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
.dk-fbtn.on {
  color: var(--text);
}
.filter-popover-chevron {
  font-size: 14px;
}
</style>
