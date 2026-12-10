<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import SelectionBar from '@/components/containers/SelectionBar.vue';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';
import Divider from '@/components/display/Divider.vue';
import IconArrowDownToLine from '@/components/icons/IconArrowDownToLine.vue';
import IconArrowUpToLine from '@/components/icons/IconArrowUpToLine.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconListChecks from '@/components/icons/IconListChecks.vue';
import IconSignal from '@/components/icons/IconSignal.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import IconUser from '@/components/icons/IconUser.vue';
import IconX from '@/components/icons/IconX.vue';
import { usePlanningSelectionBar } from '@/composables/usePlanningSelectionBar.js';

/**
 * The floating bar of the Planning page, shown to a writer while rows are selected or a batch moves them: the count
 * and the points, Select all, Move to sprint (a menu of the groups), Move to the top, Move to the bottom, Priority and
 * Assignee (menus that set the field of every selected ticket), More actions (Archive and Delete permanently) and Clear
 * selection. At 760 px or narrower the bar keeps Move to sprint, Priority, More actions and Clear selection, and More
 * actions also holds Select all, the two edge moves and Assignee. During a batch the count shows how far it is and every button is disabled. The two edge buttons are
 * disabled, with the reason as their tooltip, while the page is not sorted by planning order.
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
  <SelectionBar v-if="canWrite" aria-label="Selected tickets" :active="count > 0 || isBusy" :text="countText">
    <SelectionBarAction v-if="!isPhone" text="Select all" :disabled="isBusy || allSelected" @click="selectAll">
      <template #icon><IconListChecks size="default" /></template>
    </SelectionBarAction>
    <Divider v-if="!isPhone" vertical />
    <DropMenu :items="targets()" role="menuitem" :keep-open="false" aria-label="Move to sprint" @pick="onPickTarget">
      <template #trigger="{ open, toggle: openMenu }">
        <SelectionBarAction
          text="Move to sprint"
          aria-haspopup="menu"
          :aria-expanded="open"
          :disabled="isBusy"
          @click="openMenu"
        >
          <template #icon><IconTimer size="default" /></template>
          <template #trailing><IconChevronDown size="small" /></template>
        </SelectionBarAction>
      </template>
    </DropMenu>
    <SelectionBarAction
      v-if="!isPhone"
      text="Move to the top"
      :disabled="isBusy || !canReorder"
      :title="topTitle"
      @click="toEdge('top')"
    >
      <template #icon><IconArrowUpToLine size="default" /></template>
    </SelectionBarAction>
    <SelectionBarAction
      v-if="!isPhone"
      text="Move to the bottom"
      :disabled="isBusy || !canReorder"
      :title="bottomTitle"
      @click="toEdge('bottom')"
    >
      <template #icon><IconArrowDownToLine size="default" /></template>
    </SelectionBarAction>
    <Divider v-if="!isPhone" vertical />
    <DropMenu
      :items="priorityItems()"
      role="menuitem"
      :keep-open="false"
      :aria-label="priorityLabel"
      @pick="onPickField"
    >
      <template #trigger="{ open, toggle: openMenu }">
        <SelectionBarAction
          text="Priority"
          aria-haspopup="menu"
          :aria-expanded="open"
          :disabled="isBusy"
          @click="openMenu"
        >
          <template #icon><IconSignal size="default" /></template>
          <template #trailing><IconChevronDown size="small" /></template>
        </SelectionBarAction>
      </template>
    </DropMenu>
    <DropMenu
      v-if="!isPhone"
      :items="assigneeItems()"
      role="menuitem"
      :keep-open="false"
      :aria-label="assigneeLabel"
      @pick="onPickField"
    >
      <template #trigger="{ open, toggle: openMenu }">
        <SelectionBarAction
          text="Assignee"
          aria-haspopup="menu"
          :aria-expanded="open"
          :disabled="isBusy"
          @click="openMenu"
        >
          <template #icon><IconUser size="default" /></template>
          <template #trailing><IconChevronDown size="small" /></template>
        </SelectionBarAction>
      </template>
    </DropMenu>
    <DropMenu :items="moreItems()" role="menuitem" :keep-open="false" aria-label="More actions" @pick="onPickMore">
      <template #trigger="{ open, toggle: openMenu }">
        <SelectionBarAction
          text="More actions"
          icon-only
          aria-haspopup="menu"
          :aria-expanded="open"
          :disabled="isBusy"
          @click="openMenu"
        >
          <template #icon><IconEllipsis size="default" /></template>
        </SelectionBarAction>
      </template>
    </DropMenu>
    <Divider vertical />
    <SelectionBarAction text="Clear selection" icon-only :disabled="isBusy" @click="clear">
      <template #icon><IconX size="default" /></template>
    </SelectionBarAction>
  </SelectionBar>
</template>
