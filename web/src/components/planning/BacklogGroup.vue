<script setup>
import { computed, useId } from 'vue';
import Block from '@/components/containers/Block.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import PlanningGroupHeader from '@/components/planning/PlanningGroupHeader.vue';
import PlanningMatch from '@/components/planning/PlanningMatch.vue';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

/**
 * The backlog on the Planning page: the open tickets in no sprint, under a heading with their tally and, when no
 * sprint is active or planned, a hint to plan one. It has no bar, no state and no Start.
 */

const id = useId();
const { canWrite } = useMeta();
const { newTicketIn } = usePlanningNewTicket();
const { backlog, quiet, rowsFor } = usePlanningGroups();
const { isCollapsed, toggle } = usePlanningCollapse();
const rows = computed(() => rowsFor(backlog));
const { isFiltering, shownRowsFor, doneFrom } = usePlanningFilter();
const shownRows = computed(() => shownRowsFor(backlog));
const collapsed = computed(() => isCollapsed(backlog));
const { shownTally } = usePlanningDrag();
const tally = computed(() => shownTally(backlog, rows.value));
</script>

<template>
  <Sheet
    tag="article"
    border
    rounded="default"
    class="backlog-group"
    :data-group="backlog.code"
    :aria-labelledby="`${id}-name`"
  >
    <PlanningGroupHeader
      :id="`${id}-name`"
      title="Backlog"
      :collapsed="collapsed"
      :controls="`${id}-rows`"
      label="Tickets of the Backlog"
      @toggle="toggle(backlog)"
    >
      <template #sub>
        <Block tag="span" :class="{ 'backlog-group-would': tally.would }">{{ tally.text }}</Block>
        <PlanningMatch :group="backlog" />
      </template>
      <template v-if="canWrite" #actions>
        <Button icon aria-label="New ticket in the Backlog" title="New ticket" @click="newTicketIn('')">
          <IconPlus size="default" />
        </Button>
      </template>
      <template v-if="quiet" #hint>Plan a sprint to move tickets into it.</template>
    </PlanningGroupHeader>
    <PlanningRows
      v-if="!collapsed"
      :id="`${id}-rows`"
      :items="shownRows"
      :handle="canWrite"
      :group="backlog.code"
      draggable
      :done-from="doneFrom(shownRows)"
      :empty="isFiltering && rows.length ? 'No tickets match' : 'No tickets.'"
    />
  </Sheet>
</template>

<style scoped>
.backlog-group {
  overflow: hidden;
}

.backlog-group-would {
  color: var(--accent);
  font-weight: 600;
}
</style>
