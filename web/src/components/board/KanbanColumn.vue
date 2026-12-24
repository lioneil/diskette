<script setup>
import { computed, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import Card from '@/components/containers/Card.vue';
import CardFooter from '@/components/containers/CardFooter.vue';
import CardHeader from '@/components/containers/CardHeader.vue';
import Badge from '@/components/feedback/Badge.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import IconChevronsLeftRight from '@/components/icons/IconChevronsLeftRight.vue';
import IconEye from '@/components/icons/IconEye.vue';
import IconEyeOff from '@/components/icons/IconEyeOff.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import KanbanCard from './KanbanCard.vue';
import LaneMenu from './LaneMenu.vue';
import LaneSortButton from './LaneSortButton.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useDoneLane } from '@/composables/useDoneLane.js';
import { useLaneSortable } from '@/composables/useLaneSortable.js';
import { useLaneSorts } from '@/composables/useLaneSorts.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

const props = defineProps({
  /** The lane: its name, its counts and the tickets to show. */
  column: {
    type: /** @type {import('vue').PropType<{ name: string, total: number, hidden: number, tickets: import('@/api/tickets.js').Ticket[] }>} */ (
      Object
    ),
    required: true,
  },
  /** Whether the lane is folded into a narrow rail. */
  collapsed: { type: Boolean, default: false },
  /** Whether a filter is active, which changes what an empty lane says. */
  filtering: { type: Boolean, default: false },
});

/**
 * Events the lane sends to the parent.
 *
 * - `toggle` is sent with the lane's name when its fold button is pressed.
 *
 * @type {{(e: 'toggle', name: string): void}}
 */
const emit = defineEmits(['toggle']);

const { columnDot, columnTitle } = useBoard();
const { canWrite } = useMeta();
const { laneSort } = useLaneSorts();
const { open } = useNewTicketModal();

const title = computed(() => columnTitle(props.column.name));
const { isShowingAll, lane, windowed, emptyText, toggle } = useDoneLane(
  () => props.column,
  () => props.filtering,
  title,
);

const list = useTemplateRef('list');
useLaneSortable(useComponentElement(list));

const menu = useTemplateRef('menu');
const fold = useTemplateRef('fold');
// A collapsed lane draws no menu button, so its menu opens on the fold button.
const anchor = computed(() => (props.collapsed ? fold.value : menu.value?.button));
const { onContextmenu, onKeydown } = useContextMenu(menu, anchor, '[data-card]');
</script>

<template>
  <Card
    :id="`col-${column.name}`"
    :aria-label="title"
    :class="['kanban-column', { 'kanban-column-collapsed': collapsed }]"
    :data-collapsed="collapsed || undefined"
    bg-color="surface-2"
    data-kanban-column
    tag="section"
    @contextmenu="onContextmenu"
    @keydown="onKeydown"
  >
    <CardHeader
      :class="['kanban-column-head', { 'kanban-column-head-collapsed': collapsed }]"
      :direction="collapsed ? 'column' : 'row'"
      :gap="collapsed ? 'default' : 'small'"
    >
      <StatusDot :bg-color="columnDot(column.name)" />
      <h4 class="kanban-column-title">{{ title }}</h4>
      <Badge
        :aria-label="windowed ? `${column.tickets.length} of ${column.total} ${lane} tickets shown` : undefined"
        :variant="collapsed ? 'plain' : 'soft'"
        class="kanban-column-count"
        >{{ windowed ? `${column.tickets.length} of ${column.total}` : column.tickets.length }}</Badge
      >
      <LaneSortButton v-if="!collapsed && laneSort(column.name)" :name="column.name" :title="title" />
      <Button
        ref="fold"
        :aria-expanded="!collapsed"
        :aria-label="`${collapsed ? 'Expand' : 'Collapse'} ${title}`"
        class="kanban-column-toggle"
        data-column-toggle
        icon
        size="x-small"
        @click="emit('toggle', column.name)"
      >
        <IconChevronsLeftRight />
      </Button>
      <LaneMenu ref="menu" :name="column.name" :title="title" />
    </CardHeader>
    <List v-show="!collapsed" ref="list" :data-column="column.name" class="kanban-column-body" gap="small">
      <KanbanCard v-for="t in column.tickets" :key="t.code" :ticket="t" />
      <ListItem v-if="!column.tickets.length" data-empty>
        <EmptyMessage bordered centered>{{ emptyText }}</EmptyMessage>
      </ListItem>
    </List>
    <CardFooter
      v-if="canWrite || column.hidden > 0"
      v-show="!collapsed"
      class="kanban-column-foot"
      direction="column"
      gap="x-small"
    >
      <Button v-if="column.hidden > 0" class="kanban-column-show-toggle" @click="toggle">
        <template v-if="isShowingAll">
          <IconEyeOff size="default" />
          Show recent only
        </template>
        <template v-else>
          <IconEye size="default" />
          Show all {{ lane }}
        </template>
      </Button>
      <Button v-if="canWrite" class="kanban-column-new-ticket" @click="open(column.name)">
        <IconPlus size="default" />
        New ticket
      </Button>
    </CardFooter>
  </Card>
</template>

<style scoped>
.kanban-column {
  --kanban-column-gutter: 22px;
  display: flex;
  flex-direction: column;
  flex: 0 0 272px;
  min-width: 0;
  max-height: 100%;
  scroll-margin-left: var(--kanban-column-gutter);
  transition:
    flex-basis var(--dur) var(--ease-out),
    border-color var(--dur-fast) var(--ease);
}
.kanban-column:first-child {
  margin-left: var(--kanban-column-gutter);
}
.kanban-column:last-child {
  margin-right: var(--kanban-column-gutter);
}
.kanban-column.kanban-column-collapsed {
  flex-basis: 46px;
}

.kanban-column-head {
  padding: 9px 8px 7px 12px;
}
/* An expanded head centers its dot in a 24px row under 9px of padding; this puts a collapsed lane's dot at that height. */
.kanban-column-head.kanban-column-head-collapsed {
  padding: 17px 0 10px;
}

.kanban-column-title {
  margin: 0;
  min-width: 0;
  font-family: var(--font-sans);
  font-size: var(--fs-md);
  font-weight: 600;
  letter-spacing: 0;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kanban-column-head-collapsed .kanban-column-title {
  flex: none;
  writing-mode: vertical-rl;
}

.kanban-column-count {
  white-space: nowrap;
}
/* The count follows the title, and the space after it keeps the buttons at the end of the head */
.kanban-column-head:not(.kanban-column-head-collapsed) .kanban-column-count {
  margin-right: auto;
}
.kanban-column-head-collapsed .kanban-column-count {
  color: var(--text-dim);
}

.kanban-column-toggle :deep(svg) {
  transition: transform var(--dur) var(--ease-out);
}
.kanban-column-toggle[aria-expanded='false'] :deep(svg) {
  transform: rotate(90deg);
}

/* Room above the first card for its focus ring, which the scrolling lane would otherwise clip */
.kanban-column-body {
  flex: 1;
  min-height: 56px;
  overflow-y: auto;
  padding: 6px 8px 8px;
  border-radius: 0 0 var(--radius) var(--radius);
}

/* The lane's show all and New ticket buttons, under the scrolling list */
.kanban-column-foot {
  flex-shrink: 0;
  padding: 4px 8px 8px;
}
.kanban-column-show-toggle,
.kanban-column-new-ticket {
  width: 100%;
}
.kanban-column-show-toggle.kanban-column-show-toggle,
.kanban-column-new-ticket.kanban-column-new-ticket {
  justify-content: flex-start;
}

@media (max-width: 760px) {
  .kanban-column {
    --kanban-column-gutter: 14px;
    flex-basis: min(300px, calc(100vw - 52px));
    scroll-snap-align: start;
  }
  .kanban-column.kanban-column-collapsed {
    flex-basis: 46px;
  }
}
</style>
