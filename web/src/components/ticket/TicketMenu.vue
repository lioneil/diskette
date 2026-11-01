<script setup>
import { useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useTicketActions } from '@/composables/useTicketActions.js';

/**
 * The drawer header's More actions menu: copy the ticket's link or its file path and, with write access, archive the
 * ticket or delete it for good. open() opens it from the keyboard.
 *
 * @typedef {Object} Props
 * @property {Object} ticket - The open ticket.
 * @property {Object|null} [writes=null] - The ticket's write store; without it the menu offers only the copy items.
 */

/** @type {Props} */
const props = defineProps({
  ticket: { type: Object, required: true },
  writes: { type: Object, default: null },
});

const menu = useTemplateRef('menu');
const trigger = useTemplateRef('trigger');
const { items, run, open } = useTicketActions(() => props.ticket, props.writes, { menu, trigger });

defineExpose({ open });
</script>

<template>
  <DropMenu ref="menu" :items="items" role="menuitem" :keep-open="false" @pick="run">
    <template #lead="{ item }">
      <IconLink v-if="item.glyph === 'link'" />
      <IconCopy v-else-if="item.glyph === 'copy'" />
      <IconArchive v-else-if="item.glyph === 'archive'" />
      <IconTrash2 v-else-if="item.glyph === 'trash-2'" />
    </template>
    <template #trigger="{ open: expanded, toggle }">
      <Button
        ref="trigger"
        icon-only
        aria-label="More actions"
        title="More actions (.)"
        aria-keyshortcuts="."
        aria-haspopup="menu"
        :aria-expanded="expanded"
        @click="toggle"
      >
        <IconEllipsis />
      </Button>
    </template>
  </DropMenu>
</template>
