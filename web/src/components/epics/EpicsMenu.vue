<script setup>
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import { useDropMenuHandle } from '@/composables/useDropMenuHandle.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * The menu of an epic in the Epics card. One serves every epic of the card: an epic opens it for itself, and the
 * parent gives it the items for that epic. show(el, from, at) opens it, hide() closes it and open says whether it is
 * open.
 */
const props = defineProps({
  ...makeItemsProps({
    /** The rows of the menu, and the separators between them. */
    items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */ ([]),
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it, which a pick is emitted with. */
    itemValue: 'key',
  }),
});

/**
 * An item was chosen.
 *
 * @type {(e: 'pick', key: string) => void}
 */
const emit = defineEmits(['pick']);

const menu = useTemplateRef('menu');

defineExpose(useDropMenuHandle(menu));
</script>

<template>
  <DropMenu
    ref="menu"
    :item-title="props.itemTitle"
    :item-value="props.itemValue"
    :items="props.items"
    :keep-open="false"
    role="menuitem"
    @pick="emit('pick', $event)"
  />
</template>
