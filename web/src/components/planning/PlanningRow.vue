<script setup>
import { useTemplateRef } from 'vue';
import Avatar from '@/components/controls/Avatar.vue';
import Button from '@/components/controls/Button.vue';
import IconEllipsis from '@/components/icons/IconEllipsis.vue';
import IconGripVertical from '@/components/icons/IconGripVertical.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { usePlanningRowMenu } from '@/composables/usePlanningRowMenu.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * One ticket in a Planning group: its type, code, title, column, priority, assignee and points, as a row button that
 * opens the ticket in the drawer, with an actions button beside it. The actions button, a right click, the Menu key and
 * Shift+F10 open the row menu. The drag handle shows on hover and focus that the row can be dragged; the drag itself is
 * handled by the list the row is in.
 *
 * @typedef {Object} Props
 * @property {Object} ticket - The ticket: `code`, `title`, `type`, `column`, `priority`, `assignee` and `points`.
 * @property {boolean} [handle=false] - Whether the drag handle shows, on hover and focus.
 * @property {'main' | 'closed'} [list='main'] - The row list the row belongs to, one Tab stop each.
 * @property {boolean} [tabbable=false] - Whether this is the one row of its list that Tab reaches.
 */

/** @type {Props} */
const props = defineProps({
  ticket: { type: Object, required: true },
  handle: { type: Boolean, default: false },
  list: { type: String, default: 'main' },
  tabbable: { type: Boolean, default: false },
});

const { columnDot, columnTitle } = useBoard();
const { open } = useTicketRoute();
const { toggleFor, menuFor, isOpenFor } = usePlanningRowMenu();
const more = useTemplateRef('more');
const { onContextmenu, onKeydown } = useContextMenu(() => menuFor(props.ticket.code), more);
</script>

<template>
  <div
    :class="['dk-planning-row', { 'dk-planning-row-menu-open': isOpenFor(ticket.code) }]"
    @contextmenu="onContextmenu"
  >
    <Button
      variant="bare"
      :class="['dk-planning-row-button', { 'dk-planning-row-handled': handle }]"
      :tabindex="tabbable ? 0 : -1"
      :data-row="ticket.code"
      :data-list="list"
      @click="open(ticket.code)"
      @keydown="onKeydown"
    >
      <span v-if="handle" class="dk-planning-row-handle" aria-hidden="true"><IconGripVertical /></span>
      <TypeGlyph class="dk-planning-row-glyph" :type="ticket.type" />
      <span class="dk-planning-row-code">{{ ticket.code }}</span>
      <span class="dk-planning-row-title">{{ ticket.title }}</span>
      <span class="dk-planning-row-status">
        <span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span>
        {{ columnTitle(ticket.column) }}
      </span>
      <span class="dk-planning-row-priority">
        <PriorityMark :level="ticket.priority" />
        <span class="sr-only">{{ ticket.priority }} priority</span>
      </span>
      <span class="dk-planning-row-assignee">
        <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
        <Avatar v-else nobody />
      </span>
      <span v-if="ticket.points" class="dk-planning-row-points" :title="`${ticket.points} points`">{{
        ticket.points
      }}</span>
    </Button>
    <Button
      ref="more"
      icon-only
      class="dk-planning-row-actions"
      :tabindex="tabbable ? 0 : -1"
      aria-haspopup="menu"
      :aria-expanded="isOpenFor(ticket.code)"
      :aria-label="`Actions for ${ticket.code}`"
      @click="toggleFor(ticket.code, $event.currentTarget)"
    >
      <IconEllipsis />
    </Button>
  </div>
</template>

<style scoped>
.dk-planning-row {
  display: flex;
  align-items: center;
  gap: 2px;
  border-radius: var(--radius-sm);
}
.dk-planning-row:hover,
.dk-planning-row-menu-open {
  background: var(--hover);
}
.dk-planning-row-actions {
  flex-shrink: 0;
  margin-right: 4px;
  opacity: 0;
  transition: opacity var(--dur-instant) var(--ease);
}
.dk-planning-row:hover .dk-planning-row-actions,
.dk-planning-row:focus-within .dk-planning-row-actions,
.dk-planning-row-menu-open .dk-planning-row-actions {
  opacity: 1;
}
.dk-planning-row-button {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto auto auto 26px;
  grid-template-areas: 'glyph code title status priority assignee points';
  align-items: center;
  gap: 4px 10px;
  flex: 1;
  min-width: 0;
  padding: 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
  text-align: left;
  cursor: pointer;
}
.dk-planning-row-button.dk-planning-row-handled {
  grid-template-columns: 16px auto auto minmax(0, 1fr) auto auto auto 26px;
  grid-template-areas: 'handle glyph code title status priority assignee points';
  padding-left: 4px;
}
.dk-planning-row-menu-open .dk-planning-row-button {
  background: var(--hover);
}
.dk-planning-row-button:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: -2px;
  background: var(--hover);
}
.dk-planning-row-handle {
  grid-area: handle;
  display: inline-flex;
  color: var(--text-dim);
  opacity: 0;
  cursor: grab;
  transition: opacity var(--dur-instant) var(--ease);
}
.dk-planning-row-button:hover .dk-planning-row-handle,
.dk-planning-row-button:focus-visible .dk-planning-row-handle {
  opacity: 1;
}
.dk-planning-row-handle .i {
  width: 16px;
  height: 16px;
}
.dk-planning-row-glyph {
  grid-area: glyph;
}
.dk-planning-row-code {
  grid-area: code;
  min-width: 56px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-planning-row-title {
  grid-area: title;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dk-planning-row-status {
  grid-area: status;
  min-width: 92px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
.dk-planning-row-priority {
  grid-area: priority;
  display: inline-flex;
}
.dk-planning-row-assignee {
  grid-area: assignee;
  display: inline-flex;
}
.dk-planning-row-points {
  grid-area: points;
  justify-self: end;
  padding: 0 6px;
  border-radius: 9px;
  background: var(--hover);
  font-size: var(--fs-xs);
  font-weight: 600;
}

/* The tint a row shows for a second after it was moved to a new place */
.dk-planning-arrived,
.dk-planning-arrived .dk-planning-row-button {
  animation: dk-planning-arrive 1s var(--ease-out);
}
@keyframes dk-planning-arrive {
  from {
    background: var(--accent-soft);
  }
}

/* The fade is a change of color without movement, so it keeps its length where the page shortens other animations */
@media (prefers-reduced-motion: reduce) {
  .dk-planning-arrived,
  .dk-planning-arrived .dk-planning-row-button {
    animation-duration: 1s !important;
  }
}

/* On a phone a row takes three short lines, and the handle is left out */
@media (max-width: 760px) {
  .dk-planning-row-button,
  .dk-planning-row-button.dk-planning-row-handled {
    grid-template-columns: auto auto minmax(0, 1fr) auto auto 26px;
    grid-template-areas:
      'glyph code . priority assignee points'
      'title title title title title title'
      'status status status status status status';
    padding-left: 8px;
  }
  .dk-planning-row-handle {
    display: none;
  }
  .dk-planning-row-actions {
    opacity: 1;
    min-width: 40px;
    min-height: 40px;
    margin-right: 2px;
  }
}
</style>
