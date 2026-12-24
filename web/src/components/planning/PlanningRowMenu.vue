<script setup>
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import { usePlanningRowMenuItems } from '@/composables/usePlanningRowMenuItems.js';

/**
 * The menu of a Planning row. One serves every row: a row opens it for its ticket, and its items come from the
 * ticket's group and the viewer's access.
 */

const menu = useTemplateRef('menu');
const { items, pick, current } = usePlanningRowMenuItems(menu);
</script>

<template>
  <DropMenu ref="menu" :items="items(current)" :keep-open="false" role="menuitem" @pick="pick">
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
</template>
