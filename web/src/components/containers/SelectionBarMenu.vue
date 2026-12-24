<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * A button of the selection bar that opens a menu of actions under it, and sends the key of the picked item. The button
 * is named by `text` and shows a chevron after it, which the bar's compact mode hides; `icon-only` leaves the chevron
 * out. Name the menu with `aria-label`. Slots: `icon`, the button's icon, and `priority`, which draws the mark of a row
 * with a `prio`.
 */
const props = defineProps({
  ...makeDisabledProps(),
  ...makeItemsProps({
    /** The rows of the menu, and the separators between them. */
    items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */ ([]),
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it, which a pick is emitted with. */
    itemValue: 'key',
  }),
  /** The visible text of the button, and its accessible name and tooltip. */
  text: { type: String, default: '' },
  /** Hides the text at every width and the chevron, so the button shows its icon alone. */
  iconOnly: { type: Boolean, default: false },
});

/**
 * @type {{ (e: 'pick', key: string): void }}
 */
const emit = defineEmits(['pick']);

defineOptions({ inheritAttrs: false });
</script>

<template>
  <DropMenu
    :item-title="props.itemTitle"
    :item-value="props.itemValue"
    :items="props.items"
    :keep-open="false"
    role="menuitem"
    v-bind="$attrs"
    @pick="emit('pick', $event)"
  >
    <template #trigger="{ open, toggle }">
      <SelectionBarAction
        :aria-expanded="open"
        :disabled="props.disabled"
        :icon-only="props.iconOnly"
        :text="props.text"
        aria-haspopup="menu"
        @click="toggle"
      >
        <template #icon><slot name="icon" /></template>
        <template v-if="!props.iconOnly" #trailing><IconChevronDown size="small" /></template>
      </SelectionBarAction>
    </template>
    <template v-if="$slots.priority" #priority="slotProps"><slot name="priority" v-bind="slotProps" /></template>
  </DropMenu>
</template>
