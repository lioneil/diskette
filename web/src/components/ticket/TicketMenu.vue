<script setup>
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useTicketActions } from '@/composables/useTicketActions.js';

// The drawer header's More actions menu: archive the ticket or delete it for good.
const props = defineProps({
  ticket: { type: Object, required: true },
  writes: { type: Object, required: true },
});

const { items, run } = useTicketActions(() => props.ticket, props.writes);
</script>

<template>
  <DropMenu :items="items" role="menuitem" :keep-open="false" @pick="run">
    <template #lead="{ item }">
      <IconArchive v-if="item.glyph === 'archive'" />
      <IconTrash2 v-else-if="item.glyph === 'trash-2'" />
    </template>
    <template #trigger="{ open, toggle }">
      <Button
        icon-only
        aria-label="More actions"
        data-tip="More actions"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="toggle"
      >
        <IconEllipsis />
      </Button>
    </template>
  </DropMenu>
</template>
