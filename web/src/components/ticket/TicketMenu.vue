<script setup>
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconLink from '@/components/icons/IconLink.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useTicketActions } from '@/composables/useTicketActions.js';

/**
 * The drawer header's More actions menu: copy the ticket's link or its file path and, with write access, add a ticket to
 * this epic, archive the ticket or delete it for good. open() opens it from the keyboard.
 */
const props = defineProps({
  /** The open ticket. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Ticket>} */ (Object), required: true },
  /** The ticket's write store; without it the menu offers only the copy items. */
  writes: { type: Object, default: null },
});

const menu = useTemplateRef('menu');
const trigger = useTemplateRef('trigger');
const { items, run, open } = useTicketActions(() => props.ticket, props.writes, { menu, trigger });

defineExpose({ open });
</script>

<template>
  <DropMenu ref="menu" :items="items" :keep-open="false" role="menuitem" @pick="run">
    <template #lead="{ item }">
      <IconPlus v-if="item.glyph === 'plus'" />
      <IconLink v-else-if="item.glyph === 'link'" />
      <IconCopy v-else-if="item.glyph === 'copy'" />
      <IconArchive v-else-if="item.glyph === 'archive'" />
      <IconTrash2 v-else-if="item.glyph === 'trash-2'" />
    </template>
    <template #trigger="{ open: expanded, toggle }">
      <OverflowButton
        ref="trigger"
        :expanded="expanded"
        aria-keyshortcuts="."
        aria-label="More actions"
        title="More actions (.)"
        @click="toggle"
      />
    </template>
  </DropMenu>
</template>
