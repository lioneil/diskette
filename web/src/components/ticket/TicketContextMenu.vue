<script setup>
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import { useTicketContextMenu } from '@/composables/useTicketContextMenu.js';

/**
 * The menu of a kanban card. One serves every card: a card opens it for its ticket, and its items come from the ticket
 * and the viewer's access. It closes when its ticket leaves the board or a ticket opens in the drawer.
 */

const menu = useTemplateRef('menu');
const { items, pick, current, menuLabel } = useTicketContextMenu(menu);
</script>

<template>
  <DropMenu
    ref="menu"
    :items="items(current)"
    :aria-label="current ? menuLabel(current) : undefined"
    role="menuitem"
    :keep-open="false"
    @pick="pick"
  >
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
</template>
