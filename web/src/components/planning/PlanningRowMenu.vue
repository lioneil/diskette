<script setup>
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import { usePlanningRowMenu } from '@/composables/usePlanningRowMenu.js';

/**
 * The menu of a Planning row. One serves every row: a row opens it for its ticket, and its items come from the
 * ticket's group and the viewer's access.
 */

const menu = useTemplateRef('menu');
const { items, pick, current } = usePlanningRowMenu(menu);
</script>

<template>
  <DropMenu ref="menu" :items="items(current)" role="menuitem" :keep-open="false" @pick="pick" />
</template>
