<script setup>
import { computed, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Button from '@/components/controls/Button.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import EpicCounts from '@/components/ticket/EpicCounts.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { usePlanningEpicGestures } from '@/composables/usePlanningEpicGestures.js';

/**
 * One epic in the Epics card: a button with the epic's glyph, code and title, its progress bar and how many of its
 * tickets and points are done. Pressing it opens the epic in the ticket drawer. The button is the epic's one focus
 * target, and the card's key handling works on the markup this draws. An actions button beside it, a right click, the
 * Menu key and Shift+F10 ask the card to open the epic's menu.
 */
const props = defineProps({
  /** The epic ticket: `code` and `title`. */
  epic: { type: Object, required: true },
  /** Whether this epic is the card's one Tab stop. */
  tabbable: { type: Boolean, default: false },
  /** Whether this epic's menu is open. */
  menuOpen: { type: Boolean, default: false },
});

/**
 * The epic's button was pressed, its menu was asked for from a right click or a key, or its actions button was pressed.
 *
 * @type {{
 *   (e: 'open', code: string): void,
 *   (e: 'menu', code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null): void,
 *   (e: 'toggle-menu', code: string, el: HTMLElement): void,
 * }}
 */
const emit = defineEmits(['open', 'menu', 'toggle-menu']);

const { progressOf } = useEpicProgress();
const p = computed(() => progressOf(props.epic.code));
const more = useTemplateRef('more');
const { onContextmenu, onKeydown } = usePlanningEpicGestures(() => props.epic.code, emit, more);
</script>

<template>
  <ListItem
    :data-epic-item="epic.code"
    :class="['planning-epic', { 'planning-epic-open': menuOpen }]"
    @contextmenu="onContextmenu"
    @keydown="onKeydown"
  >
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
      <EpicCounts :progress="p" />
    </Button>
    <OverflowButton
      ref="more"
      size="small"
      class="planning-epic-actions"
      :label="`Actions for ${epic.code}`"
      :expanded="menuOpen"
      :tabindex="tabbable ? 0 : -1"
      @click="emit('toggle-menu', epic.code, $event.currentTarget)"
    />
  </ListItem>
</template>

<style scoped>
.planning-epic {
  position: relative;
}

.planning-epic-actions {
  position: absolute;
  top: 3px;
  right: 4px;
  opacity: 0;
}

.planning-epic:hover .planning-epic-actions,
.planning-epic:focus-within .planning-epic-actions,
.planning-epic-open .planning-epic-actions {
  opacity: 1;
}

.planning-epic:hover .planning-epic-button,
.planning-epic-open .planning-epic-button {
  background: var(--hover);
}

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

/* On a phone the actions button shows at rest */
@media (max-width: 760px) {
  .planning-epic-actions {
    opacity: 1;
  }
}

/* An icon button grows to 40 px at this width, so the title leaves room for it */
@media (max-width: 640px) {
  .planning-epic-title {
    padding-right: 32px;
  }
}
</style>
