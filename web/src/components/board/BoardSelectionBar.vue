<script setup>
import SelectionBar from '@/components/containers/SelectionBar.vue';
import SelectionBarMenu from '@/components/containers/SelectionBarMenu.vue';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';
import Divider from '@/components/display/Divider.vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconX from '@/components/icons/IconX.vue';
import { useBoardSelectionBar } from '@/composables/useBoardSelectionBar.js';

/**
 * The floating bar of the board, shown to a writer while cards are selected or a batch moves them: the count and the
 * points, Move to (a menu of the lanes the board shows) and Clear selection. During a batch the count shows how far it
 * is and both buttons are disabled.
 */

const { canWrite, count, isBusy, countText, targets, onPickTarget, clear } = useBoardSelectionBar();
</script>

<template>
  <SelectionBar v-if="canWrite" aria-label="Selected tickets" :active="count > 0 || isBusy" :text="countText">
    <SelectionBarMenu text="Move to" aria-label="Move to" :items="targets()" :disabled="isBusy" @pick="onPickTarget">
      <template #icon><IconColumns3 size="default" /></template>
    </SelectionBarMenu>
    <Divider vertical />
    <SelectionBarAction text="Clear selection" icon-only :disabled="isBusy" @click="clear">
      <template #icon><IconX size="default" /></template>
    </SelectionBarAction>
  </SelectionBar>
</template>
