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
import LabelChip from '@/components/ticket/LabelChip.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useAvatar } from '@/composables/useAvatar.js';
import { useChipFit } from '@/composables/useChipFit.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningRowMenu } from '@/composables/usePlanningRowMenu.js';
import { usePlanningRowSelect } from '@/composables/usePlanningRowSelect.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';

/**
 * One ticket in a Planning group: its type, code, title, labels, column, priority, assignee and points, as a row button
 * that opens the ticket in the drawer, with an actions button beside it. The actions button, a right click, the Menu key
 * and Shift+F10 open the row menu. The drag handle shows on hover and focus that the row can be dragged; the drag itself
 * is handled by the list the row is in. The row keeps to one line: the title ends in an ellipsis when it does not fit,
 * and at most three labels show, only as many as fit whole, then a count of the rest. While a selection is dragged, the
 * rows in it fade in place, and the lifted copy of a selected row shows a badge with how many rows go with it.
 */
const props = defineProps({
  /** The ticket: `code`, `title`, `type`, `labels`, `column`, `priority`, `assignee` and `points`. */
  ticket: { type: Object, required: true },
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
const { count: selectedCount } = usePlanningSelection();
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

/** The labels the row draws as chips, the first three that fit whole, and the rest counted in the "+N" chip. */
const { shown: shownLabels, hidden: hiddenLabels } = useChipFit(labelsBox, row, () => props.ticket.labels, 3);

/** The hidden labels as a phrase, "label mcp" or "labels mcp and server", for the count chip's tooltip. */
const hiddenLabelsLabel = computed(() => listed(hiddenLabels.value, 'label'));
</script>

<template>
  <Flex
    ref="row"
    align="center"
    gap="x-small"
    data-planning-row
    :class="[
      'planning-row',
      {
        'planning-row-open': isOpenFor(ticket.code),
        'planning-row-selected': select.isSelected.value,
        'planning-row-selecting': select.isSelecting.value,
        'planning-row-faded': isFaded(ticket.code),
      },
    ]"
    v-bind="select.pressAttrs.value"
    @contextmenu="onContextmenu"
  >
    <Badge
      v-if="select.isSelected.value && selectedCount > 1"
      color="primary"
      variant="solid"
      class="planning-row-count"
      data-planning-row-count
      aria-hidden="true"
      >{{ selectedCount }}</Badge
    >
    <Checkbox
      v-if="selectable"
      class="planning-row-select"
      data-select
      hide-details
      tabindex="-1"
      :aria-label="`Select ${ticket.code}`"
      :model-value="select.isSelected.value"
      :disabled="select.isBusy.value"
      @click="select.onCheckboxClick"
    />
    <Button
      unstyled
      class="planning-row-button"
      :tabindex="tabbable ? 0 : -1"
      :data-row="ticket.code"
      :data-list="list"
      @click="select.onClick"
      @mousedown="select.onMousedown"
      @keydown="onKeydown"
    >
      <Grid
        tag="span"
        :template="
          handle ? '16px auto auto minmax(0, 1fr) auto auto auto 26px' : 'auto auto minmax(0, 1fr) auto auto auto 26px'
        "
        gap="small"
        :class="[
          'planning-row-grid',
          { 'planning-row-grid-handled': handle, 'planning-row-grid-labelled': labelsLabel },
        ]"
      >
        <Flex v-if="handle" tag="span" inline gap="none" aria-hidden="true" class="planning-row-handle">
          <IconGripVertical size="default" />
        </Flex>
        <Flex tag="span" inline gap="none" class="planning-row-glyph">
          <TypeGlyph :ticket-type="ticket.type" />
          <VisuallyHidden>{{ cap(ticket.type) }}</VisuallyHidden>
        </Flex>
        <Block tag="span" class="planning-row-code">{{ ticket.code }}</Block>
        <Flex tag="span" align="center" gap="small" class="planning-row-summary">
          <Block tag="span" :title="ticket.title" class="planning-row-title">{{ ticket.title }}</Block>
          <VisuallyHidden v-if="labelsLabel">{{ labelsLabel }}</VisuallyHidden>
          <Flex v-if="labelsLabel" ref="labels" tag="span" gap="x-small" aria-hidden="true" class="planning-row-labels">
            <LabelChip v-for="l in shownLabels" :key="l" :text="l" size="small" />
            <Chip v-if="hiddenLabels.length" size="small" :title="hiddenLabelsLabel">+{{ hiddenLabels.length }}</Chip>
          </Flex>
        </Flex>
        <ColumnStatus class="planning-row-status" :column="ticket.column" />
        <Flex tag="span" inline gap="none" class="planning-row-priority">
          <PriorityMark :level="ticket.priority" />
          <VisuallyHidden>{{ ticket.priority }} priority</VisuallyHidden>
        </Flex>
        <Flex tag="span" inline gap="none" class="planning-row-assignee">
          <Avatar v-if="ticket.assignee" :handle="ticket.assignee" aria-hidden="true" data-planning-row-avatar />
          <Avatar v-else nobody aria-hidden="true" data-planning-row-avatar />
          <VisuallyHidden v-if="ticket.assignee">assigned to {{ name }}</VisuallyHidden>
          <VisuallyHidden v-else>unassigned</VisuallyHidden>
        </Flex>
        <Flex v-if="ticket.points" tag="span" inline gap="none" class="planning-row-points">
          <Badge aria-hidden="true" :title="pointsLabel">{{ ticket.points }}</Badge>
          <VisuallyHidden>{{ pointsLabel }}</VisuallyHidden>
        </Flex>
        <VisuallyHidden v-if="select.isSelected.value">selected</VisuallyHidden>
      </Grid>
    </Button>
    <OverflowButton
      ref="more"
      class="planning-row-actions"
      :aria-label="`Actions for ${ticket.code}`"
      :expanded="isOpenFor(ticket.code)"
      :tabindex="tabbable ? 0 : -1"
      :data-actions="ticket.code"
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
  border-radius: 11px;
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

.planning-row-labels {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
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
.planning-row.planning-row-faded,
.planning-row.planning-row-faded:hover,
.planning-row.planning-row-faded.planning-row-open,
.planning-row.planning-row-faded.planning-row-selected,
.planning-row.planning-row-faded.planning-row-selected:hover {
  background: transparent;
}

.planning-row-faded .planning-row-title {
  color: var(--text-dim);
}

.planning-row-faded .planning-row-glyph,
.planning-row-faded .planning-row-priority,
.planning-row-faded .planning-row-button .planning-row-handle,
.planning-row-faded .planning-row-status :deep([aria-hidden='true']) {
  opacity: 0.5;
}

.planning-row-faded .planning-row-assignee [data-planning-row-avatar] {
  background: color-mix(in srgb, var(--sheet-bg-color) 50%, transparent);
  color: var(--text-dim);
}

.planning-row-faded .planning-row-assignee [data-planning-row-avatar]:not([data-color='default']) {
  background: color-mix(in srgb, var(--color-tint) 50%, transparent);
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

@media (prefers-reduced-motion: reduce) {
  .planning-row-faded,
  .planning-row-faded * {
    transition: none;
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

  .planning-row-labels {
    grid-area: labels;
  }

  .planning-row-grid.planning-row-grid-labelled {
    grid-template-areas:
      'glyph code . priority assignee points'
      'title title title title title title'
      'status status labels labels labels labels';
  }

  .planning-row-grid-labelled .planning-row-status {
    min-width: 0;
  }

  .planning-row-handle {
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
