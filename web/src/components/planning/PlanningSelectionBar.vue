<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import SelectionBar from '@/components/containers/SelectionBar.vue';
import SelectionBarAction from '@/components/controls/SelectionBarAction.vue';
import Divider from '@/components/display/Divider.vue';
import IconArrowDownToLine from '@/components/icons/IconArrowDownToLine.vue';
import IconArrowUpToLine from '@/components/icons/IconArrowUpToLine.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconListChecks from '@/components/icons/IconListChecks.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import IconX from '@/components/icons/IconX.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningSelectionBar } from '@/composables/usePlanningSelectionBar.js';
import { usePlanningTargets } from '@/composables/usePlanningTargets.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

/**
 * The floating bar of the Planning page, shown to a writer while rows are selected or a batch moves them: the count
 * and the points, Select all, Move to sprint (a menu of the groups), Move to the top, Move to the bottom and Clear
 * selection. During a batch the count shows how far it is and every button is disabled. The two edge buttons are
 * disabled, with the reason as their tooltip, while the page is not sorted by planning order.
 */

const { canWrite } = useMeta();
const { count, selectAll, clear } = usePlanningSelection();
const { toEdge, isBusy } = usePlanningBatchMoves();
const { targets } = usePlanningTargets();
const { canReorder } = usePlanningView();
const { allSelected, countText, topTitle, bottomTitle, onPickTarget } = usePlanningSelectionBar();
</script>

<template>
  <SelectionBar v-if="canWrite" aria-label="Selected tickets" :active="count > 0 || isBusy" :text="countText">
    <SelectionBarAction text="Select all" :disabled="isBusy || allSelected" @click="selectAll">
      <template #icon><IconListChecks size="default" /></template>
    </SelectionBarAction>
    <Divider vertical />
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
      text="Move to the top"
      :disabled="isBusy || !canReorder"
      :title="topTitle"
      @click="toEdge('top')"
    >
      <template #icon><IconArrowUpToLine size="default" /></template>
    </SelectionBarAction>
    <SelectionBarAction
      text="Move to the bottom"
      :disabled="isBusy || !canReorder"
      :title="bottomTitle"
      @click="toEdge('bottom')"
    >
      <template #icon><IconArrowDownToLine size="default" /></template>
    </SelectionBarAction>
    <Divider vertical />
    <SelectionBarAction text="Clear selection" icon-only :disabled="isBusy" @click="clear">
      <template #icon><IconX size="default" /></template>
    </SelectionBarAction>
  </SelectionBar>
</template>
