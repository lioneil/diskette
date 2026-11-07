<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import IconCheckCheck from '@/components/icons/IconCheckCheck.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconZap from '@/components/icons/IconZap.vue';
import PlanningMatch from '@/components/planning/PlanningMatch.vue';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import Badge from '@/components/feedback/Badge.vue';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { useSprintActions } from '@/composables/useSprintActions.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { useSprintGroup } from '@/composables/useSprintGroup.js';
import { useSprintMenu } from '@/composables/useSprintMenu.js';

/**
 * A sprint on the Planning page: its card (name, code, state, dates, tally, goal and progress) with its ticket rows
 * under it. The chevron collapses the rows.
 */
const props = defineProps({
  /** The sprint, as `GET /api/v1/sprints` lists it. */
  sprint: { type: /** @type {import('vue').PropType<import('@/api/sprints.js').Sprint>} */ (Object), required: true },
  /** Whether the group is inside Closed sprints, which sets its heading level and its Tab stop. */
  closed: { type: Boolean, default: false },
});

const id = useId();
const { canWrite } = useMeta();
const { isCollapsed, toggle } = usePlanningCollapse();
const { rows, dates, days, stateText } = useSprintGroup(() => props.sprint);
const { startReason, busy, start, complete } = useSprintActions(() => props.sprint);
const { items, pick } = useSprintMenu(() => props.sprint);
const menu = useTemplateRef('menu');
const more = useTemplateRef('more');
const { onContextmenu, onKeydown } = useContextMenu(menu, more);
const collapsed = computed(() => isCollapsed(props.sprint));
const { shownTally } = usePlanningDrag();
const tally = computed(() => shownTally(props.sprint, rows.value));
const { isFiltering, shownRowsFor } = usePlanningFilter();
const shownRows = computed(() => shownRowsFor(props.sprint));
const takesDrops = computed(() => props.sprint.state !== 'closed');
</script>

<template>
  <article
    :class="['card', 'dk-sprint-group', { 'dk-sprint-group-active': sprint.state === 'active' }]"
    :data-group="sprint.code"
    :aria-labelledby="`${id}-name`"
  >
    <div class="dk-sprint-group-head" @contextmenu="onContextmenu" @keydown="onKeydown">
      <Button
        class="dk-sprint-group-chevron"
        icon
        data-chevron
        :aria-expanded="!collapsed"
        :aria-controls="`${id}-rows`"
        :aria-label="`Tickets of ${sprint.name}`"
        @click="toggle(sprint)"
      >
        <IconChevronDown />
      </Button>
      <div class="dk-sprint-group-titles">
        <component :is="closed ? 'h3' : 'h2'" :id="`${id}-name`">{{ sprint.name }}</component>
        <div class="dk-sprint-group-sub">
          <Badge>{{ sprint.code }}</Badge>
          <Badge :variant="sprint.state === 'active' ? 'soft' : 'default'">{{ stateText }}</Badge>
          <span>{{ dates }}</span>
          <span :class="{ 'dk-sprint-group-would': tally.would }">{{ tally.text }}</span>
          <PlanningMatch :group="sprint" />
        </div>
      </div>
      <div class="dk-sprint-group-actions">
        <template v-if="canWrite && sprint.state === 'planned'">
          <Button
            variant="outline"
            class="sprint-group-action"
            :aria-disabled="startReason || busy ? 'true' : undefined"
            :aria-busy="busy || undefined"
            :aria-describedby="startReason ? `${id}-why` : undefined"
            :title="startReason || undefined"
            @click="start"
          >
            <IconZap class="sprint-group-action-icon" /> Start
          </Button>
          <span v-if="startReason" :id="`${id}-why`" class="sr-only">{{ startReason }}</span>
        </template>
        <Button
          v-if="canWrite && sprint.state === 'active'"
          variant="primary"
          class="sprint-group-action"
          :aria-disabled="busy ? 'true' : undefined"
          :aria-busy="busy || undefined"
          @click="complete"
        >
          <IconCheckCheck class="sprint-group-action-icon" /> Complete
        </Button>
        <DropMenu ref="menu" :items="items" role="menuitem" :keep-open="false" @pick="pick">
          <template #trigger="{ open, toggle: openMenu }">
            <Button
              ref="more"
              icon
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="`Actions for ${sprint.code}`"
              @click="openMenu"
            >
              <IconEllipsis />
            </Button>
          </template>
        </DropMenu>
      </div>
    </div>
    <div class="dk-sprint-group-body">
      <p v-if="sprint.goal" class="dk-sprint-group-goal">{{ sprint.goal }}</p>
      <SprintProgress :sprint="sprint" :days="days" />
    </div>
    <PlanningRows
      v-if="!collapsed"
      :id="`${id}-rows`"
      :items="shownRows"
      :list="closed ? 'closed' : 'main'"
      :handle="canWrite && takesDrops"
      :group="sprint.code"
      :draggable="takesDrops"
      :empty="
        isFiltering && rows.length
          ? 'No tickets match'
          : canWrite && takesDrops
            ? 'No tickets. Drag tickets here.'
            : 'No tickets.'
      "
    />
  </article>
</template>

<style scoped>
.dk-sprint-group-would {
  color: var(--accent);
  font-weight: 600;
}
.dk-sprint-group-active {
  border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
}
.dk-sprint-group-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 12px 6px 8px;
}
.dk-sprint-group-chevron {
  margin-top: 1px;
}
.dk-sprint-group-chevron svg {
  font-size: 16px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}
.dk-sprint-group-chevron[aria-expanded='true'] svg {
  transform: none;
}
.sprint-group-action-icon {
  font-size: 14px;
}
.dk-sprint-group-titles {
  flex: 1;
  min-width: 0;
  padding-top: 3px;
}
.dk-sprint-group-titles :is(h2, h3) {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
  overflow-wrap: anywhere;
}
.dk-sprint-group-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin-top: 6px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-sprint-group-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 16px 14px 44px;
}
.dk-sprint-group-goal {
  margin: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-body);
  color: var(--text);
  overflow-wrap: anywhere;
}
@media (max-width: 760px) {
  .dk-sprint-group-body {
    padding-left: 16px;
  }
}
.dk-sprint-group-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.dk-sprint-group-actions .sprint-group-action[aria-disabled='true'] {
  opacity: 0.5;
  cursor: not-allowed;
}
.dk-sprint-group-actions .sprint-group-action[aria-disabled='true']::before {
  display: none;
}
</style>
