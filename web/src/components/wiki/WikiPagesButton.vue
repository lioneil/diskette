<script setup>
import Button from '@/components/controls/Button.vue';
import IconPanelLeft from '@/components/icons/IconPanelLeft.vue';
import { useWikiPagesSheetState } from '@/composables/useWikiPagesSheetState.js';

/** The header's button that opens the Pages sheet, shown where there is no room for the rail. */

const { sheetOpen, openSheet } = useWikiPagesSheetState();
</script>

<template>
  <Button :aria-expanded="sheetOpen" aria-haspopup="dialog" data-wiki-pages-button variant="solid" @click="openSheet()">
    <IconPanelLeft size="default" />
    Pages
  </Button>
</template>
