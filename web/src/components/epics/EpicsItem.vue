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
import { useEpicsGestures } from '@/composables/useEpicsGestures.js';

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
const { onContextmenu, onKeydown } = useEpicsGestures(() => props.epic.code, emit, more);
</script>

<template>
  <ListItem
    :data-epic-item="epic.code"
    :class="['epics-item', { 'epics-item-open': menuOpen }]"
    @contextmenu="onContextmenu"
    @keydown="onKeydown"
  >
    <Button
      unstyled
      class="epics-item-button"
      :tabindex="tabbable ? 0 : -1"
      :data-epic="epic.code"
      @click="emit('open', epic.code)"
    >
      <Flex tag="span" align="center" gap="small">
        <TypeGlyph ticket-type="epic" />
        <Block tag="span" class="epics-item-code">{{ epic.code }}</Block>
      </Flex>
      <Block tag="span" class="epics-item-title">{{ epic.title }}</Block>
      <ProgressBar :model-value="p.percent" color="success" aria-hidden="true" />
      <EpicCounts :progress="p" />
    </Button>
    <OverflowButton
      ref="more"
      size="small"
      class="epics-item-actions"
      :aria-label="`Actions for ${epic.code}`"
      :expanded="menuOpen"
      :tabindex="tabbable ? 0 : -1"
      @click="emit('toggle-menu', epic.code, $event.currentTarget)"
    />
  </ListItem>
</template>

<style scoped>
.epics-item {
  position: relative;
}

.epics-item-actions {
  position: absolute;
  top: 3px;
  right: 4px;
  opacity: 0;
}

.epics-item:hover .epics-item-actions,
.epics-item:focus-within .epics-item-actions,
.epics-item-open .epics-item-actions {
  opacity: 1;
}

.epics-item:hover .epics-item-button,
.epics-item-open .epics-item-button {
  background: var(--hover);
}

.epics-item-button {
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

.epics-item-button:hover {
  background: var(--hover);
}

.epics-item-button:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 0;
  background: var(--hover);
}

.epics-item-code {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.epics-item-title {
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

/* On a phone the actions button shows at rest */
@media (max-width: 760px) {
  .epics-item-actions {
    opacity: 1;
  }
}

/* An icon button grows to 40 px at this width, so the title leaves room for it */
@media (max-width: 640px) {
  .epics-item-title {
    padding-right: 32px;
  }
}
</style>
