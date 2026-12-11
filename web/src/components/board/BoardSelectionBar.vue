<script setup>
import SelectionBar from '@/components/containers/SelectionBar.vue';
import SelectionBarMenu from '@/components/containers/SelectionBarMenu.vue';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';
import Divider from '@/components/display/Divider.vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconSignal from '@/components/icons/IconSignal.vue';
import IconUser from '@/components/icons/IconUser.vue';
import IconX from '@/components/icons/IconX.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import { useBoardSelectionBar } from '@/composables/useBoardSelectionBar.js';

/**
 * The floating bar of the board, shown to a writer while cards are selected or a batch moves them: the count and the
 * points, Move to (a menu of the lanes the board shows), Priority and Assign to (menus that set the field of every
 * selected ticket), More actions (Archive and Delete permanently) and Clear selection. At 760 px or narrower the bar
 * keeps Move to, Priority, More actions and Clear selection, and More actions also holds Assign to. During a batch the
 * count shows how far it is and every button is disabled.
 */

const {
  canWrite,
  count,
  isBusy,
  countText,
  targets,
  onPickTarget,
  isPhone,
  priorityItems,
  assigneeItems,
  moreItems,
  priorityLabel,
  assigneeLabel,
  onPickField,
  onPickMore,
  clear,
} = useBoardSelectionBar();
</script>

<template>
  <SelectionBar v-if="canWrite" aria-label="Selected tickets" :active="count > 0 || isBusy" :text="countText">
    <SelectionBarMenu text="Move to" aria-label="Move to" :items="targets()" :disabled="isBusy" @pick="onPickTarget">
      <template #icon><IconColumns3 size="default" /></template>
    </SelectionBarMenu>
    <Divider v-if="!isPhone" vertical />
    <SelectionBarMenu
      text="Priority"
      :aria-label="priorityLabel"
      :items="priorityItems()"
      :disabled="isBusy"
      @pick="onPickField"
    >
      <template #icon><IconSignal size="default" /></template>
      <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
    </SelectionBarMenu>
    <SelectionBarMenu
      v-if="!isPhone"
      text="Assign to"
      :aria-label="assigneeLabel"
      :items="assigneeItems()"
      :disabled="isBusy"
      @pick="onPickField"
    >
      <template #icon><IconUser size="default" /></template>
    </SelectionBarMenu>
    <SelectionBarMenu
      text="More actions"
      icon-only
      aria-label="More actions"
      :items="moreItems()"
      :disabled="isBusy"
      @pick="onPickMore"
    >
      <template #icon><IconEllipsis size="default" /></template>
    </SelectionBarMenu>
    <Divider vertical />
    <SelectionBarAction text="Clear selection" icon-only :disabled="isBusy" @click="clear">
      <template #icon><IconX size="default" /></template>
    </SelectionBarAction>
  </SelectionBar>
</template>
