<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import PlanningGroupHeader from '@/components/planning/PlanningGroupHeader.vue';
import PlanningMatch from '@/components/planning/PlanningMatch.vue';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import SprintGroupAction from '@/components/planning/SprintGroupAction.vue';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import Badge from '@/components/feedback/Badge.vue';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';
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
const { newTicketIn } = usePlanningNewTicket();
const { rows, dates, days, stateText } = useSprintGroup(() => props.sprint);
const { startReason, busy, start, complete } = useSprintActions(() => props.sprint);
const { items, pick } = useSprintMenu(() => props.sprint);
const menu = useTemplateRef('menu');
const more = useTemplateRef('more');
const { onContextmenu, onKeydown } = useContextMenu(menu, more);
const collapsed = computed(() => isCollapsed(props.sprint));
const { shownTally } = usePlanningDrag();
const tally = computed(() => shownTally(props.sprint, rows.value));
const { isFiltering, shownRowsFor, doneFrom } = usePlanningFilter();
const shownRows = computed(() => shownRowsFor(props.sprint));
const takesDrops = computed(() => props.sprint.state !== 'closed');
const isPhone = useMediaQuery('(max-width: 760px)');
const hasAction = computed(() => canWrite.value && ['planned', 'active'].includes(props.sprint.state));
const dropHint = computed(() =>
  canWrite.value && takesDrops.value ? 'No tickets. Drag tickets here.' : 'No tickets.',
);
const empty = computed(() => (isFiltering.value && rows.value.length ? 'No tickets match' : dropHint.value));
</script>

<template>
  <Card
    :aria-labelledby="`${id}-name`"
    :class="['sprint-group', { 'sprint-group-active': sprint.state === 'active' }]"
    :data-group="sprint.code"
    tag="article"
  >
    <PlanningGroupHeader
      :id="`${id}-name`"
      :collapsed="collapsed"
      :controls="`${id}-rows`"
      :tag="closed ? 'h3' : 'h2'"
      :title="sprint.name"
      :toggle-aria-label="`Tickets of ${sprint.name}`"
      @contextmenu="onContextmenu"
      @keydown="onKeydown"
      @toggle="toggle(sprint)"
    >
      <template #sub>
        <Badge>{{ sprint.code }}</Badge>
        <Badge :color="sprint.state === 'active' ? 'primary' : 'default'">{{ stateText }}</Badge>
        <Block tag="span">{{ dates }}</Block>
        <Block :class="{ 'sprint-group-would': tally.would }" tag="span">{{ tally.text }}</Block>
        <PlanningMatch :group="sprint" />
      </template>
      <template #actions>
        <SprintGroupAction
          v-if="hasAction && !isPhone"
          :busy="busy"
          :described-by="`${id}-why`"
          :reason="startReason"
          :state="sprint.state"
          @complete="complete"
          @start="start"
        />
        <Button
          v-if="hasAction"
          :aria-label="`New ticket in ${sprint.name}`"
          icon
          title="New ticket"
          @click="newTicketIn(sprint.code)"
        >
          <IconPlus size="default" />
        </Button>
        <DropMenu ref="menu" :items="items" :keep-open="false" role="menuitem" @pick="pick">
          <template #trigger="{ open, toggle: openMenu }">
            <OverflowButton ref="more" :aria-label="`Actions for ${sprint.code}`" :expanded="open" @click="openMenu" />
          </template>
        </DropMenu>
      </template>
    </PlanningGroupHeader>
    <CardBody class="sprint-group-body">
      <Flex direction="column" gap="default">
        <p v-if="sprint.goal" class="sprint-group-goal">{{ sprint.goal }}</p>
        <SprintProgress :days="days" :sprint="sprint" />
        <Flex v-if="hasAction && isPhone" gap="none" @contextmenu="onContextmenu" @keydown="onKeydown">
          <SprintGroupAction
            :busy="busy"
            :described-by="`${id}-why`"
            :reason="startReason"
            :state="sprint.state"
            block
            @complete="complete"
            @start="start"
          />
        </Flex>
      </Flex>
    </CardBody>
    <PlanningRows
      v-if="!collapsed"
      :id="`${id}-rows`"
      :done-from="doneFrom(shownRows)"
      :draggable="takesDrops"
      :empty="empty"
      :group="sprint.code"
      :handle="canWrite && takesDrops"
      :items="shownRows"
      :list="closed ? 'closed' : 'main'"
    />
  </Card>
</template>

<style scoped>
.sprint-group {
  overflow: hidden;
}

.sprint-group.sprint-group-active {
  border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
}

.sprint-group-would {
  color: var(--accent);
  font-weight: 600;
}

.sprint-group-body {
  padding: 4px 16px 14px 44px;
}

.sprint-group-goal {
  margin: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-body);
  color: var(--text);
  overflow-wrap: anywhere;
}

@media (max-width: 760px) {
  .sprint-group-body {
    padding-left: 16px;
  }
}
</style>
