<script setup>
import Block from '@/components/containers/Block.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';

/**
 * One ticket in an epic's Tickets section: a button with the ticket's type glyph, code and title, its column and its
 * points. Pressing it opens the ticket in the drawer. The button is the row's one focus target, and the section's key
 * handling works on the markup this draws.
 */
const props = defineProps({
  /** The ticket: `code`, `title`, `type`, `column` and `points`. */
  ticket: { type: Object, required: true },
  /** Whether this row is the list's one Tab stop. */
  tabbable: { type: Boolean, default: false },
});

/**
 * The row's button was pressed.
 *
 * @type {(e: 'open', code: string) => void}
 */
const emit = defineEmits(['open']);

const { columnDot, columnTitle } = useBoard();
const { count } = useFormat();
</script>

<template>
  <ListItem>
    <Button
      unstyled
      class="epic-ticket-row-button"
      :tabindex="props.tabbable ? 0 : -1"
      :data-epic-ticket="props.ticket.code"
      @click="emit('open', props.ticket.code)"
    >
      <TypeGlyph :ticket-type="props.ticket.type" class="epic-ticket-row-glyph" />
      <Block tag="span" class="epic-ticket-row-code">{{ props.ticket.code }}</Block>
      <Block tag="span" class="epic-ticket-row-title">{{ props.ticket.title }}</Block>
      <Block tag="span" class="epic-ticket-row-column">
        <StatusDot :bg-color="columnDot(props.ticket.column)" />
        {{ columnTitle(props.ticket.column) }}
      </Block>
      <Block tag="span" class="epic-ticket-row-points">
        <Badge v-if="props.ticket.points" :title="count(props.ticket.points, 'point')">{{ props.ticket.points }}</Badge>
      </Block>
    </Button>
  </ListItem>
</template>

<style scoped>
.epic-ticket-row-button {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto auto;
  grid-template-areas: 'glyph code title column points';
  column-gap: 8px;
  align-items: start;
  width: calc(100% + 16px);
  margin: 0 -8px;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}
.epic-ticket-row-button:hover {
  background: var(--hover);
}
.epic-ticket-row-button:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 0;
  background: var(--hover);
}
.epic-ticket-row-glyph {
  grid-area: glyph;
  height: 20px;
  align-items: center;
}
.epic-ticket-row-code {
  grid-area: code;
  min-width: 56px;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.epic-ticket-row-title {
  grid-area: title;
  min-width: 0;
  overflow-wrap: anywhere;
}
.epic-ticket-row-column {
  grid-area: column;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 92px;
  height: 20px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
.epic-ticket-row-points {
  grid-area: points;
  justify-self: end;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  min-width: 26px;
  height: 20px;
}
@media (max-width: 760px) {
  .epic-ticket-row-button {
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    grid-template-areas:
      'glyph code title title'
      '. column column points';
    row-gap: 2px;
    padding: 8px;
  }
  .epic-ticket-row-column {
    min-width: 0;
  }
}
</style>
