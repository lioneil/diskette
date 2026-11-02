<script setup>
import { computed, useId } from 'vue';
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import PlanningMatch from '@/components/planning/PlanningMatch.vue';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

/**
 * The backlog on the Planning page: the open tickets in no sprint, under a heading with their tally and, when no
 * sprint is active or planned, a hint to plan one. It has no bar, no state and no Start.
 */

const id = useId();
const { canWrite } = useMeta();
const { backlog, quiet, rowsFor } = usePlanningGroups();
const { isCollapsed, toggle } = usePlanningCollapse();
const rows = computed(() => rowsFor(backlog));
const { isFiltering, shownRowsFor } = usePlanningFilter();
const shownRows = computed(() => shownRowsFor(backlog));
const collapsed = computed(() => isCollapsed(backlog));
const { shownTally } = usePlanningDrag();
const tally = computed(() => shownTally(backlog, rows.value));
</script>

<template>
  <article class="card dk-backlog-group" :data-group="backlog.code" :aria-labelledby="`${id}-name`">
    <div class="dk-backlog-group-head">
      <Button
        class="dk-backlog-group-chevron"
        icon-only
        data-chevron
        :aria-expanded="!collapsed"
        :aria-controls="`${id}-rows`"
        aria-label="Tickets of the Backlog"
        @click="toggle(backlog)"
      >
        <IconChevronDown />
      </Button>
      <div class="dk-backlog-group-titles">
        <h2 :id="`${id}-name`">Backlog</h2>
        <div class="dk-backlog-group-sub">
          <span :class="{ 'dk-backlog-group-would': tally.would }">{{ tally.text }}</span>
          <PlanningMatch :group="backlog" />
        </div>
        <p v-if="quiet" class="dk-backlog-group-hint">Plan a sprint to move tickets into it.</p>
      </div>
    </div>
    <PlanningRows
      v-if="!collapsed"
      :id="`${id}-rows`"
      :rows="shownRows"
      :handle="canWrite"
      :group="backlog.code"
      draggable
      :empty="isFiltering && rows.length ? 'No tickets match' : 'No tickets.'"
    />
  </article>
</template>

<style scoped>
.dk-backlog-group-would {
  color: var(--accent);
  font-weight: 600;
}
.dk-backlog-group-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 12px 10px 8px;
}
.dk-backlog-group-chevron {
  margin-top: 1px;
}
.dk-backlog-group-chevron .i {
  width: 16px;
  height: 16px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}
.dk-backlog-group-chevron[aria-expanded='true'] .i {
  transform: none;
}
.dk-backlog-group-titles {
  flex: 1;
  min-width: 0;
  padding-top: 3px;
}
.dk-backlog-group-titles h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
}
.dk-backlog-group-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin-top: 6px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-backlog-group-hint {
  margin: 6px 0 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
}
</style>
