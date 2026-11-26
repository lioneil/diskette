<script setup>
import { computed, useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Button from '@/components/controls/Button.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useFieldChip } from '@/composables/useFieldChip.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

// A ticket's type glyph. With items it is the button that opens the type menu, with ariaLabel as its accessible name and
// ariaLabel plus the shortcut as its tooltip; without items it is a plain glyph named by ariaLabel.
const props = defineProps({
  ...makeItemsProps({
    /** The menu's items; the glyph is drawn plain when there are none. */
    items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[] | null} */ (null),
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it. */
    itemValue: 'key',
  }),
  /** The ticket's type, which the glyph shows. */
  ticketType: { type: String, required: true },
  /**
   * The accessible name, which a caller writes as `aria-label`, shown, with the shortcut, as the tooltip, such as
   * `Type: Bug`.
   */
  ariaLabel: { type: String, required: true },
  /** The key that opens the menu, shown in the tooltip and as aria-keyshortcuts. */
  shortcut: { type: String, default: null },
});

/**
 * `pick` and `step` pass the menu's events.
 *
 * @type {{ (event: 'pick', value: string): void, (event: 'step', value: string): void }}
 */
const emit = defineEmits(['pick', 'step']);

const tip = computed(() => (props.shortcut ? `${props.ariaLabel} (${props.shortcut})` : props.ariaLabel));
const trigger = useTemplateRef('trigger');
const { open, element } = useFieldChip(trigger);
defineExpose({ open, element });
</script>

<template>
  <DropMenu
    v-if="items"
    :items="items"
    :item-title="itemTitle"
    :item-value="itemValue"
    role="menuitemradio"
    :keep-open="false"
    name="Type"
    @pick="emit('pick', $event)"
    @step="emit('step', $event)"
  >
    <template #trigger="{ open: shown, toggle, keys }">
      <Button
        ref="trigger"
        icon
        size="x-small"
        :aria-label="ariaLabel"
        :title="tip"
        aria-haspopup="menu"
        :aria-expanded="shown"
        :aria-keyshortcuts="shortcut || undefined"
        @click="toggle"
        @keydown="keys"
      >
        <TypeGlyph :ticket-type="ticketType" size="default" />
      </Button>
    </template>
    <template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>
  </DropMenu>
  <TypeGlyph v-else :ticket-type="ticketType" size="default" role="img" :aria-label="ariaLabel" :title="ariaLabel" />
</template>
