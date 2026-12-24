<script setup>
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import { useWikiPageMenu } from '@/composables/useWikiPageMenu.js';

/** The menu of a row of the page tree. One serves every row: a row opens it for its page. */

const menu = useTemplateRef('menu');
const { items, current, pick } = useWikiPageMenu(menu);
</script>

<template>
  <DropMenu
    ref="menu"
    :aria-label="current.name || undefined"
    :items="[...items]"
    :keep-open="false"
    role="menuitem"
    @pick="pick"
  />
</template>
