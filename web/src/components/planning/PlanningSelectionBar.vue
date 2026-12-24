<script setup>
import SelectionBar from '@/components/containers/SelectionBar.vue';
import SelectionBarMenu from '@/components/containers/SelectionBarMenu.vue';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';
import Divider from '@/components/display/Divider.vue';
import IconArrowDownToLine from '@/components/icons/IconArrowDownToLine.vue';
import IconArrowUpToLine from '@/components/icons/IconArrowUpToLine.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconListChecks from '@/components/icons/IconListChecks.vue';
import IconSignal from '@/components/icons/IconSignal.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import IconUser from '@/components/icons/IconUser.vue';
import IconX from '@/components/icons/IconX.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import { usePlanningSelectionBar } from '@/composables/usePlanningSelectionBar.js';

/**
 * The floating bar of the Planning page, shown to a writer while rows are selected or a batch moves them: the count
 * and the points, Select all, Move to sprint (a menu of the groups), Move to the top, Move to the bottom, Priority and
 * Assignee (menus that set the field of every selected ticket), More actions (Archive and Delete permanently) and
 * Clear selection. At 760 px or narrower the bar keeps Move to sprint, Priority, More actions and Clear selection, and
 * More actions also holds Select all, the two edge moves and Assignee. During a batch the count shows how far it is
 * and every button is disabled. The two edge buttons are disabled, with the reason as their tooltip, while the page is
 * not sorted by planning order.
 */

const {
  canWrite,
  count,
  isBusy,
  canReorder,
  allSelected,
  countText,
  topTitle,
  bottomTitle,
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
  selectAll,
  clear,
  toEdge,
} = usePlanningSelectionBar();
</script>

<template>
  <SelectionBar v-if="canWrite" :active="count > 0 || isBusy" :text="countText" aria-label="Selected tickets">
    <SelectionBarAction v-if="!isPhone" :disabled="isBusy || allSelected" text="Select all" @click="selectAll">
      <template #icon><IconListChecks size="default" /></template>
    </SelectionBarAction>
    <Divider v-if="!isPhone" vertical />
    <SelectionBarMenu
      :disabled="isBusy"
      :items="targets()"
      aria-label="Move to sprint"
      text="Move to sprint"
      @pick="onPickTarget"
    >
      <template #icon><IconTimer size="default" /></template>
    </SelectionBarMenu>
    <SelectionBarAction
      v-if="!isPhone"
      :disabled="isBusy || !canReorder"
      :title="topTitle"
      text="Move to the top"
      @click="toEdge('top')"
    >
      <template #icon><IconArrowUpToLine size="default" /></template>
    </SelectionBarAction>
    <SelectionBarAction
      v-if="!isPhone"
      :disabled="isBusy || !canReorder"
      :title="bottomTitle"
      text="Move to the bottom"
      @click="toEdge('bottom')"
    >
      <template #icon><IconArrowDownToLine size="default" /></template>
    </SelectionBarAction>
    <Divider v-if="!isPhone" vertical />
    <SelectionBarMenu
      :aria-label="priorityLabel"
      :disabled="isBusy"
      :items="priorityItems()"
      text="Priority"
      @pick="onPickField"
    >
      <template #icon><IconSignal size="default" /></template>
      <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
    </SelectionBarMenu>
    <SelectionBarMenu
      v-if="!isPhone"
      :aria-label="assigneeLabel"
      :disabled="isBusy"
      :items="assigneeItems()"
      text="Assignee"
      @pick="onPickField"
    >
      <template #icon><IconUser size="default" /></template>
    </SelectionBarMenu>
    <SelectionBarMenu
      :disabled="isBusy"
      :items="moreItems()"
      aria-label="More actions"
      icon-only
      text="More actions"
      @pick="onPickMore"
    >
      <template #icon><IconEllipsis size="default" /></template>
    </SelectionBarMenu>
    <Divider vertical />
    <SelectionBarAction :disabled="isBusy" icon-only text="Clear selection" @click="clear">
      <template #icon><IconX size="default" /></template>
    </SelectionBarAction>
  </SelectionBar>
</template>
