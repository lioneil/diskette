<script setup>
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import IconArrowUp from '@/components/icons/IconArrowUp.vue';
import IconArrowDown from '@/components/icons/IconArrowDown.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * The sort button and its menu. The parent owns the choices; a pick or a step from the closed button is passed up.
 * `disabled` disables the button, and the menu cannot open.
 */
defineProps({
  ...makeItemsProps({
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it. */
    itemValue: 'key',
  }),
  ...makeDisabledProps(),
  /** The current choice, drawn on the button. */
  text: { type: String, required: true },
  /** The sort direction. When set, an arrow follows the text and the button's name says the direction. */
  direction: { type: String, default: undefined, validator: (v) => v === 'asc' || v === 'desc' },
  /** What a screen reader hears before a choice stepped from the closed button. */
  name: { type: String, default: 'Sort by' },
});

/**
 * Events the control sends to the parent.
 *
 * - `pick` is sent with the row's key when a row is chosen from the open menu.
 * - `step` is sent with the row's key when the arrow keys change the choice from the closed button.
 *
 * @type {{(e: 'pick', key: string): void; (e: 'step', key: string): void}}
 */
const emit = defineEmits(['pick', 'step']);

const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <DropMenu
    :items="items"
    :item-title="itemTitle"
    :item-value="itemValue"
    role="menuitemradio"
    :keep-open="false"
    :name="name"
    @pick="emit('pick', $event)"
    @step="emit('step', $event)"
  >
    <template #trigger="{ open, toggle, keys }">
      <Button
        size="small"
        class="sort-control-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        :aria-label="direction ? `Sort by ${text}, ${direction === 'asc' ? 'ascending' : 'descending'}` : undefined"
        :disabled="disabled"
        @click="toggle"
        @keydown="keys"
      >
        <IconArrowUpDown size="default" class="sort-control-icon" />
        <template v-if="!isPhone">{{ text }}</template>
        <VisuallyHidden v-else>{{ text }}</VisuallyHidden>
        <component
          :is="direction === 'asc' ? IconArrowUp : IconArrowDown"
          v-if="direction"
          size="default"
          class="sort-control-direction"
        />
        <IconChevronDown size="small" />
      </Button>
    </template>
  </DropMenu>
</template>

<style scoped>
.sort-control-button {
  flex-shrink: 0;
}
.sort-control-button[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}
.sort-control-icon,
.sort-control-direction {
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .sort-control-button {
    min-height: 36px;
  }
}
</style>
