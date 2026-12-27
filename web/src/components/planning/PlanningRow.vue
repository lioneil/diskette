<script setup>
import { computed, useTemplateRef } from 'vue';
import ColumnStatus from '@/components/board/ColumnStatus.vue';
import Block from '@/components/containers/Block.vue';
import Chip from '@/components/containers/Chip.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Avatar from '@/components/images/Avatar.vue';
import Button from '@/components/controls/Button.vue';
import Checkbox from '@/components/controls/Checkbox.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import Badge from '@/components/feedback/Badge.vue';
import IconGripVertical from '@/components/icons/IconGripVertical.vue';
import DueDate from '@/components/ticket/DueDate.vue';
import LabelChip from '@/components/ticket/LabelChip.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useAvatar } from '@/composables/useAvatar.js';
import { useChipFit } from '@/composables/useChipFit.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useDueDate } from '@/composables/useDueDate.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningRowMenu } from '@/composables/usePlanningRowMenu.js';
import { usePlanningRowSelect } from '@/composables/usePlanningRowSelect.js';

/**
 * One ticket in a Planning group: its type, code, title, labels, due date, column, priority, assignee and points, as a row button
 * that opens the ticket in the drawer, with an actions button beside it. The actions button, a right click, the Menu key
 * and Shift+F10 open the row menu. The drag handle shows on hover and focus that the row can be dragged; the drag itself
 * is handled by the list the row is in. The row keeps to one line: the title ends in an ellipsis when it does not fit,
 * and at most three labels show, only as many as fit whole, then a count of the rest. While a selection is dragged, the
 * rows in it fade in place, and the lifted copy of a selected row shows a badge with how many rows go with it.
 */
const props = defineProps({
  /** The ticket: `code`, `title`, `type`, `labels`, `due`, `column`, `resolved`, `priority`, `assignee` and `points`. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Ticket>} */ (Object), required: true },
  /** Whether the drag handle shows, on hover and focus. */
  handle: { type: Boolean, default: false },
  /** The row list the row belongs to, `main` or `closed`, one Tab stop each. */
  list: { type: String, default: 'main' },
  /** Whether this is the one row of its list that Tab reaches. */
  tabbable: { type: Boolean, default: false },
  /** Whether the row can join the selection, which shows its checkbox. */
  selectable: { type: Boolean, default: false },
});

const select = usePlanningRowSelect(
  () => props.ticket.code,
  () => props.selectable,
);
const { isFaded } = usePlanningDrag();
const isRowFaded = computed(() => isFaded(props.ticket.code));
const { cap, count, listed } = useFormat();
const { name } = useAvatar(() => props.ticket.assignee);
const { toggleFor, menuFor, isOpenFor } = usePlanningRowMenu();
const more = useTemplateRef('more');
const { onContextmenu, onKeydown } = useContextMenu(() => menuFor(props.ticket.code), more);

/** The ticket's points as a phrase, "1 point" or "3 points", for the badge's tooltip and the row's name. */
const pointsLabel = computed(() => count(props.ticket.points, 'point'));

/** The ticket's labels as a phrase, "label web" or "labels web and cli", for the row's name. */
const labelsLabel = computed(() => listed(props.ticket.labels, 'label'));

const rowRef = useTemplateRef('row');
const labelsRef = useTemplateRef('labels');
const row = useComponentElement(rowRef);
const labelsBox = useComponentElement(labelsRef);
const summaryRef = useTemplateRef('summary');
const summary = useComponentElement(summaryRef);

const { dueOf } = useDueDate();

/** The labels the row draws as chips, the first three that fit whole, and the rest counted in the "+N" chip. */
const {
  shown: shownLabels,
  hidden: hiddenLabels,
  isCountShown,
} = useChipFit(
  labelsBox,
  row,
  () => props.ticket.labels,
  3,
  () => dueOf(props.ticket)?.text,
  // A dated row holds its title at a minimum width, so its summary overflows when the count chip leaves no room for it.
  summary,
);

/** The hidden labels as a phrase, "label mcp" or "labels mcp and server", for the count chip's tooltip. */
const hiddenLabelsLabel = computed(() => listed(hiddenLabels.value, 'label'));
</script>

<template>
  <Flex
    ref="row"
    :class="[
      'planning-row',
      {
        'planning-row-open': isOpenFor(ticket.code),
        'planning-row-selected': select.isSelected.value,
        'planning-row-selecting': select.isSelecting.value,
      },
    ]"
    :data-planning-row-faded="isRowFaded || undefined"
    align="center"
    data-planning-row
    gap="x-small"
    v-bind="select.pressAttrs.value"
    @contextmenu="onContextmenu"
  >
    <Badge
      v-if="select.hasOthers.value"
      aria-hidden="true"
      class="planning-row-count"
      color="primary"
      data-planning-row-count
      variant="solid"
      >{{ select.count.value }}</Badge
    >
    <Checkbox
      v-if="selectable"
      :aria-label="`Select ${ticket.code}`"
      :disabled="select.isBusy.value"
      :model-value="select.isSelected.value"
      class="planning-row-select"
      data-select
      hide-details
      tabindex="-1"
      @click="select.onCheckboxClick"
    />
    <Button
      :data-list="list"
      :data-row="ticket.code"
      :tabindex="tabbable ? 0 : -1"
      class="planning-row-button"
      unstyled
      @click="select.onClick"
      @keydown="onKeydown"
      @mousedown="select.onMousedown"
    >
      <Grid
        :class="[
          'planning-row-grid',
          { 'planning-row-grid-handled': handle, 'planning-row-grid-extras': labelsLabel || ticket.due },
        ]"
        :template="
          handle ? '16px auto auto minmax(0, 1fr) auto auto auto 26px' : 'auto auto minmax(0, 1fr) auto auto auto 26px'
        "
        gap="small"
        tag="span"
      >
        <Flex v-if="handle" aria-hidden="true" class="planning-row-handle" gap="none" inline tag="span">
          <IconGripVertical size="default" />
        </Flex>
        <Flex class="planning-row-glyph" gap="none" inline tag="span">
          <TypeGlyph :ticket-type="ticket.type" />
          <VisuallyHidden>{{ cap(ticket.type) }}</VisuallyHidden>
        </Flex>
        <Block class="planning-row-code" tag="span">{{ ticket.code }}</Block>
        <Flex ref="summary" align="center" class="planning-row-summary" gap="small" tag="span">
          <Block :title="ticket.title" class="planning-row-title" tag="span">{{ ticket.title }}</Block>
          <VisuallyHidden v-if="labelsLabel">{{ labelsLabel }}</VisuallyHidden>
          <Flex v-if="labelsLabel || ticket.due" class="planning-row-extras" gap="small" tag="span">
            <Flex
              v-if="labelsLabel"
              ref="labels"
              :class="['planning-row-labels', { 'planning-row-labels-counted': !shownLabels.length && isCountShown }]"
              aria-hidden="true"
              gap="x-small"
              tag="span"
            >
              <LabelChip v-for="l in shownLabels" :key="l" :text="l" size="small" />
              <Chip v-if="hiddenLabels.length && isCountShown" :title="hiddenLabelsLabel" size="small"
                >+{{ hiddenLabels.length }}</Chip
              >
            </Flex>
            <DueDate :ticket="ticket" class="planning-row-due" />
          </Flex>
        </Flex>
        <ColumnStatus :column="ticket.column" class="planning-row-status" />
        <Flex class="planning-row-priority" gap="none" inline tag="span">
          <PriorityMark :level="ticket.priority" />
          <VisuallyHidden>{{ ticket.priority }} priority</VisuallyHidden>
        </Flex>
        <Flex class="planning-row-assignee" gap="none" inline tag="span">
          <Avatar v-if="ticket.assignee" :faded="isRowFaded" :handle="ticket.assignee" aria-hidden="true" />
          <Avatar v-else :faded="isRowFaded" aria-hidden="true" nobody />
          <VisuallyHidden v-if="ticket.assignee">assigned to {{ name }}</VisuallyHidden>
          <VisuallyHidden v-else>unassigned</VisuallyHidden>
        </Flex>
        <Flex v-if="ticket.points" class="planning-row-points" gap="none" inline tag="span">
          <Badge :title="pointsLabel" aria-hidden="true">{{ ticket.points }}</Badge>
          <VisuallyHidden>{{ pointsLabel }}</VisuallyHidden>
        </Flex>
        <VisuallyHidden v-if="select.isSelected.value">selected</VisuallyHidden>
      </Grid>
    </Button>
    <OverflowButton
      ref="more"
      :aria-label="`Actions for ${ticket.code}`"
      :data-actions="ticket.code"
      :expanded="isOpenFor(ticket.code)"
      :tabindex="tabbable ? 0 : -1"
      class="planning-row-actions"
      @click="toggleFor(ticket.code, $event.currentTarget)"
    />
  </Flex>
</template>

<style scoped>
.planning-row {
  position: relative;
  container: planning-row / inline-size;
  border-radius: var(--radius-sm);
}

/* The count badge shows only on the lifted copy of a selected row, which its list turns on */
.planning-row > .planning-row-count {
  display: none;
  position: absolute;
  top: -9px;
  right: -6px;
  z-index: 2;
  min-width: 22px;
  height: 22px;
  border-radius: var(--radius-pill);
  font-size: var(--fs-xs);
  box-shadow: 0 0 0 2px var(--surface);
}

.planning-row:hover,
.planning-row-open {
  background: var(--hover);
}

.planning-row-select {
  flex: none;
  margin-left: var(--space-2);
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease);
}

.planning-row:hover .planning-row-select,
.planning-row:focus-within .planning-row-select,
.planning-row-selected .planning-row-select,
.planning-row-selecting .planning-row-select {
  opacity: 1;
}

.planning-row-actions {
  flex-shrink: 0;
  margin-right: 4px;
  opacity: 0;
}

.planning-row:hover .planning-row-actions,
.planning-row:focus-within .planning-row-actions,
.planning-row-open .planning-row-actions {
  opacity: 1;
}

.planning-row-button {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
  text-align: left;
  cursor: pointer;
}

.planning-row-open .planning-row-button {
  background: var(--hover);
}

.planning-row-button:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: -2px;
  background: var(--hover);
}

.planning-row-selected {
  --due-date-mix: 35%;
  background: var(--accent-soft);
}

.planning-row-selected:hover,
.planning-row-selected.planning-row-open {
  background: color-mix(in srgb, var(--accent) 14%, var(--accent-soft));
}

.planning-row-selected .planning-row-button,
.planning-row-selected .planning-row-button:focus-visible {
  background: transparent;
}

.planning-row-grid {
  grid-template-areas: 'glyph code title status priority assignee points';
  align-items: center;
  padding: 8px;
}

.planning-row-grid-handled {
  grid-template-areas: 'handle glyph code title status priority assignee points';
  padding-left: 4px;
}

.planning-row-handle {
  grid-area: handle;
  color: var(--text-dim);
  opacity: 0;
  cursor: grab;
  transition: opacity var(--dur-instant) var(--ease);
}

.planning-row-button:hover .planning-row-handle,
.planning-row-button:focus-visible .planning-row-handle {
  opacity: 1;
}

.planning-row-glyph {
  grid-area: glyph;
}

.planning-row-code {
  grid-area: code;
  min-width: 56px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.planning-row-summary {
  grid-area: title;
  min-width: 0;
}

.planning-row-title {
  grid-area: title;
  flex: 1 1 0;
  min-width: 40%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Until the row is narrow, the labels and the date are items of the summary itself, so the labels give way to both */
.planning-row-extras {
  display: contents;
}

.planning-row-labels {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
}

/* A date does not shrink, so on a dated row the labels give way first. A count chip on its own keeps its width while the
   title gives up its share, down to a width that still reads. The count goes when even that leaves it no room. */
.planning-row-summary:has(.planning-row-due) .planning-row-title {
  flex-basis: 40%;
  min-width: 7.5rem;
}

.planning-row-summary:has(.planning-row-due) .planning-row-labels {
  flex-shrink: 1000;
}

.planning-row-summary:has(.planning-row-due) .planning-row-labels-counted {
  min-width: max-content;
}

.planning-row-status {
  grid-area: status;
  min-width: 92px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}

.planning-row-priority {
  grid-area: priority;
}

.planning-row-assignee {
  grid-area: assignee;
}

.planning-row-points {
  grid-area: points;
  justify-self: end;
}

/* A row in a dragged selection, and the place the dragged row left, lose their fill and dim their text and marks */
.planning-row[data-planning-row-faded],
.planning-row[data-planning-row-faded]:hover,
.planning-row[data-planning-row-faded].planning-row-open,
.planning-row[data-planning-row-faded].planning-row-selected,
.planning-row[data-planning-row-faded].planning-row-selected:hover {
  background: transparent;
}

[data-planning-row-faded] .planning-row-title {
  color: var(--text-dim);
}

[data-planning-row-faded] .planning-row-glyph,
[data-planning-row-faded] .planning-row-priority,
[data-planning-row-faded] .planning-row-button .planning-row-handle,
[data-planning-row-faded] .planning-row-status :deep([data-status-dot]) {
  opacity: 0.5;
}

/* The tint a row shows for a second after it was moved to a new place */
.planning-row-arrived,
.planning-row-arrived .planning-row-button {
  animation: planning-row-arrive 1s var(--ease-out);
}

@keyframes planning-row-arrive {
  from {
    background: var(--accent-soft);
  }
}

/* The fade is a change of color without movement, so it keeps its length where the page shortens other animations */
@media (prefers-reduced-motion: reduce) {
  .planning-row-arrived,
  .planning-row-arrived .planning-row-button {
    animation-duration: 1s !important;
  }
}

/* A row narrower than 560 px takes three short lines, and the handle is left out */
@container planning-row (width < 560px) {
  .planning-row-grid {
    grid-template-columns: auto auto minmax(0, 1fr) auto auto 26px;
  }

  .planning-row-grid,
  .planning-row-grid.planning-row-grid-handled {
    grid-template-areas:
      'glyph code . priority assignee points'
      'title title title title title title'
      'status status status status status status';
    padding: 8px;
  }

  .planning-row-summary {
    display: contents;
  }

  .planning-row-title {
    min-width: 0;
  }

  /* The date and the labels share the last line, the date first */
  .planning-row-extras {
    display: flex;
    grid-area: labels;
    min-width: 0;
  }

  .planning-row-due {
    order: -1;
  }

  .planning-row-grid.planning-row-grid-extras {
    grid-template-areas:
      'glyph code . priority assignee points'
      'title title title title title title'
      'status status labels labels labels labels';
  }

  .planning-row-grid-extras .planning-row-status {
    min-width: 0;
  }

  .planning-row-handle {
    display: none;
  }
}

/* A dated row takes the three lines sooner, below the width that leaves its title room beside the date */
@container planning-row (560px <= width < 640px) {
  .planning-row-grid:has(.planning-row-due) {
    grid-template-columns: auto auto minmax(0, 1fr) auto auto 26px;
    grid-template-areas:
      'glyph code . priority assignee points'
      'title title title title title title'
      'status status labels labels labels labels';
    padding: 8px;
  }

  .planning-row-summary:has(.planning-row-due) {
    display: contents;
  }

  .planning-row-summary:has(.planning-row-due) .planning-row-title {
    min-width: 0;
  }

  .planning-row-summary:has(.planning-row-due) .planning-row-extras {
    display: flex;
    grid-area: labels;
    min-width: 0;
  }

  .planning-row-summary:has(.planning-row-due) .planning-row-due {
    order: -1;
  }

  .planning-row-grid:has(.planning-row-due) .planning-row-status {
    min-width: 0;
  }

  .planning-row-grid:has(.planning-row-due) .planning-row-handle {
    display: none;
  }
}

/* On a phone the actions button shows at rest */
@media (max-width: 760px) {
  .planning-row-select {
    opacity: 1;
  }

  .planning-row-actions {
    opacity: 1;
    margin-right: 2px;
  }
}
</style>
