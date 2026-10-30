<script setup>
import { computed, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import IconChevronsLeftRight from '@/components/icons/IconChevronsLeftRight.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import KanbanCard from './KanbanCard.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useLaneSortable } from '@/composables/useLaneSortable.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicket } from '@/composables/useNewTicket.js';

const props = defineProps({
  column: { type: Object, required: true },
  collapsed: { type: Boolean, default: false },
  filtering: { type: Boolean, default: false },
});
defineEmits(['toggle']);

const { columnDot, columnTitle } = useBoard();
const { canWrite } = useMeta();
const { open } = useNewTicket();

const title = computed(() => columnTitle(props.column.name));

const list = useTemplateRef('list');
useLaneSortable(list);
</script>

<template>
  <section :id="`col-${column.name}`" :class="['kcol', { collapsed }]" :aria-label="title">
    <div class="kcol-head">
      <span class="status-dot" :style="{ '--dot': columnDot(column.name) }" aria-hidden="true"></span>
      <h4>{{ title }}</h4>
      <span class="wip">{{ column.tickets.length }}</span>
      <Button
        icon-only
        size="xs"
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
        {{ filtering ? 'No tickets match the filters.' : 'Nothing here.' }}
      </div>
    </div>
    <div v-if="canWrite" class="kcol-foot">
      <Button class="dk-new-ticket" @click="open(column.name)"><IconPlus class="s16" /> New ticket</Button>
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
/* The lane's New ticket button, under the scrolling list */
.dk-board-wrap .kcol-foot {
  padding: 4px 8px 8px;
  flex-shrink: 0;
}
.dk-new-ticket {
  color: var(--text-dim);
}
.dk-new-ticket:hover,
.dk-new-ticket:focus-visible {
  color: var(--text);
}
/* Room above the first card for its focus ring, which the scrolling lane would otherwise clip */
.dk-board-wrap .kcol-body {
  padding-top: 6px;
}
.dk-board-wrap .kcol-head .btn .i {
  transition: transform var(--dur) var(--ease-out);
}
.dk-board-wrap .kcol.collapsed .kcol-head .btn .i {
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
