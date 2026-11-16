<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Button from '@/components/controls/Button.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFormat } from '@/composables/useFormat.js';

/**
 * One epic in the Epics card: a button with the epic's glyph, code and title, its progress bar and how many of its
 * tickets and points are done. Pressing it opens the epic in the ticket drawer. The button is the epic's one focus
 * target, and the card's key handling works on the markup this draws.
 */
const props = defineProps({
  /** The epic ticket: `code` and `title`. */
  epic: { type: Object, required: true },
  /** Whether this epic is the card's one Tab stop. */
  tabbable: { type: Boolean, default: false },
});

/**
 * The epic's button was pressed.
 *
 * @type {(e: 'open', code: string) => void}
 */
const emit = defineEmits(['open']);

const { progressOf } = useEpicProgress();
const { count } = useFormat();
const p = computed(() => progressOf(props.epic.code));
</script>

<template>
  <ListItem :data-epic-item="epic.code">
    <Button
      unstyled
      class="planning-epic-button"
      :tabindex="tabbable ? 0 : -1"
      :data-epic="epic.code"
      @click="emit('open', epic.code)"
    >
      <Flex tag="span" align="center" gap="small">
        <TypeGlyph ticket-type="epic" />
        <Block tag="span" class="planning-epic-code">{{ epic.code }}</Block>
      </Flex>
      <Block tag="span" class="planning-epic-title">{{ epic.title }}</Block>
      <ProgressBar :model-value="p.percent" color="success" aria-hidden="true" />
      <Block tag="span" class="planning-epic-counts">
        <Block tag="span" class="planning-epic-counts-number">{{ p.done }}</Block>
        of {{ count(p.total, 'ticket') }} done,
        <Block tag="span" class="planning-epic-counts-number">{{ p.donePoints }}</Block>
        of {{ count(p.totalPoints, 'point') }}
      </Block>
    </Button>
  </ListItem>
</template>

<style scoped>
.planning-epic-button {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 8px 12px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
  text-align: left;
  cursor: pointer;
}

.planning-epic-button:hover {
  background: var(--hover);
}

.planning-epic-button:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 0;
  background: var(--hover);
}

.planning-epic-code {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.planning-epic-title {
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.planning-epic-counts {
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.planning-epic-counts-number {
  display: inline;
  font-weight: 600;
  color: var(--text);
}
</style>
