<script setup>
import { computed, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import IconChevronsLeftRight from '@/components/icons/IconChevronsLeftRight.vue';
import IconEye from '@/components/icons/IconEye.vue';
import IconEyeOff from '@/components/icons/IconEyeOff.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import KanbanCard from './KanbanCard.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useDoneLane } from '@/composables/useDoneLane.js';
import { useLaneSortable } from '@/composables/useLaneSortable.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

const props = defineProps({
  column: {
    type: /** @type {import('vue').PropType<{ name: string, total: number, hidden: number, tickets: import('@/api/tickets.js').Ticket[] }>} */ (
      Object
    ),
    required: true,
  },
  collapsed: { type: Boolean, default: false },
  filtering: { type: Boolean, default: false },
});
defineEmits(['toggle']);

const { columnDot, columnTitle } = useBoard();
const { canWrite } = useMeta();
const { open } = useNewTicketModal();

const title = computed(() => columnTitle(props.column.name));
const { isShowingAll, lane, windowed, emptyText, toggle } = useDoneLane(
  () => props.column,
  () => props.filtering,
  title,
);

const list = useTemplateRef('list');
useLaneSortable(list);
</script>

<template>
  <section :id="`col-${column.name}`" :class="['kcol', { collapsed }]" :aria-label="title">
    <div class="kcol-head">
      <StatusDot :color="columnDot(column.name)" />
      <h4>{{ title }}</h4>
      <span
        class="wip"
        :aria-label="windowed ? `${column.tickets.length} of ${column.total} ${lane} tickets shown` : undefined"
        >{{ windowed ? `${column.tickets.length} of ${column.total}` : column.tickets.length }}</span
      >
      <Button
        icon
        size="x-small"
        class="kanban-column-toggle"
        :aria-expanded="!collapsed"
        :aria-label="`${collapsed ? 'Expand' : 'Collapse'} ${title}`"
        @click="$emit('toggle', column.name)"
      >
        <IconChevronsLeftRight />
      </Button>
    </div>
    <div ref="list" class="kcol-body" role="list" :data-column="column.name">
      <KanbanCard v-for="t in column.tickets" :key="t.code" :ticket="t" />
      <div v-if="!column.tickets.length" class="kcol-empty">
        {{ emptyText }}
      </div>
    </div>
    <div v-if="canWrite || column.hidden > 0" class="kcol-foot">
      <Button v-if="column.hidden > 0" class="dk-done-toggle" @click="toggle">
        <template v-if="isShowingAll"><IconEyeOff class="kanban-column-footer-icon" /> Show recent only</template>
        <template v-else><IconEye class="kanban-column-footer-icon" /> Show all {{ lane }}</template>
      </Button>
      <Button v-if="canWrite" class="dk-new-ticket" @click="open(column.name)"
        ><IconPlus class="kanban-column-footer-icon" /> New ticket</Button
      >
    </div>
  </section>
</template>

<style scoped>
.dk-board-wrap .kcol {
  --dk-gx: 22px;
  margin: 0;
  max-height: 100%;
}
.dk-board-wrap .kcol:first-child {
  margin-left: var(--dk-gx);
}
.dk-board-wrap .kcol:last-child {
  margin-right: var(--dk-gx);
}
.dk-board-wrap .kcol {
  scroll-margin-left: var(--dk-gx);
  transition:
    flex-basis var(--dur) var(--ease-out),
    border-color var(--dur-fast) var(--ease);
}
.dk-board-wrap .kcol:not(.collapsed) .kcol-head {
  padding-right: 8px;
}
/* The lane's show all and New ticket buttons, under the scrolling list */
.dk-board-wrap .kcol-foot {
  padding: 4px 8px 8px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dk-new-ticket,
.dk-done-toggle {
  width: 100%;
  justify-content: flex-start;
  color: var(--text-dim);
}
.dk-new-ticket:hover,
.dk-new-ticket:focus-visible,
.dk-done-toggle:hover,
.dk-done-toggle:focus-visible {
  color: var(--text);
}
.kanban-column-footer-icon {
  font-size: 16px;
}
/* Room above the first card for its focus ring, which the scrolling lane would otherwise clip */
.dk-board-wrap .kcol-body {
  padding-top: 6px;
}
.dk-board-wrap .kcol-head .kanban-column-toggle svg {
  transition: transform var(--dur) var(--ease-out);
}
.dk-board-wrap .kcol.collapsed .kcol-head .kanban-column-toggle svg {
  transform: rotate(90deg);
}
/* An expanded head centers its dot in a 24px row under 9px of padding; this puts a collapsed lane's dot at that height. */
.dk-board-wrap .kcol.collapsed .kcol-head {
  padding-top: 17px;
}

@media (max-width: 760px) {
  .dk-board-wrap .kcol {
    --dk-gx: 14px;
    flex-basis: min(300px, calc(100vw - 52px));
    scroll-snap-align: start;
  }
  .dk-board-wrap .kcol.collapsed {
    flex-basis: 46px;
  }
}
</style>
