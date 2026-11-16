<script setup>
import { computed, useId } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Button from '@/components/controls/Button.vue';
import HighlightedText from '@/components/controls/HighlightedText.vue';
import ProgressBar from '@/components/feedback/ProgressBar.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconFunnel from '@/components/icons/IconFunnel.vue';
import PlanningEpicTickets from '@/components/planning/PlanningEpicTickets.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';

/**
 * One epic in the Epics card: a head with a chevron, the epic's code and title (the Filter epics match marked), its
 * progress and a funnel button that narrows the page to the epic, and, while it is expanded, its tickets under the
 * head. A click anywhere on the head expands or collapses the epic; the funnel only picks. The epic's summary is its
 * one focus target and tree item, and the card's key handling works on the markup this draws.
 */
const props = defineProps({
  /** The epic ticket: `code` and `title`. */
  epic: { type: Object, required: true },
  /** Whether this epic is the card's one Tab stop. */
  tabbable: { type: Boolean, default: false },
  /** Whether the epic's code is in the Epic filter. */
  picked: { type: Boolean, default: false },
  /** Whether the epic's tickets are shown. */
  expanded: { type: Boolean, default: false },
});

/**
 * The head was clicked, the funnel was pressed, or a ticket of the epic was picked.
 *
 * @type {{ (e: 'toggle'): void, (e: 'pick'): void, (e: 'open', code: string): void }}
 */
const emit = defineEmits(['toggle', 'pick', 'open']);

const id = useId();
const { progressOf } = useEpicProgress();
const { marked } = usePlanningEpics();
const { count } = useFormat();
const p = computed(() => progressOf(props.epic.code));
const funnelText = computed(() => (props.picked ? 'Show all tickets' : 'Show only its tickets'));
</script>

<template>
  <ListItem
    role="none"
    :data-epic-item="epic.code"
    :class="['planning-epic', { 'planning-epic-picked': picked, 'planning-epic-expanded': expanded }]"
  >
    <Flex gap="small" align="start" class="planning-epic-head" @click="emit('toggle')">
      <IconChevronDown size="default" aria-hidden="true" class="planning-epic-chevron" />
      <Flex
        role="treeitem"
        :tabindex="tabbable ? 0 : -1"
        :aria-expanded="expanded"
        :aria-labelledby="`${id}-code ${id}-title`"
        :aria-owns="expanded ? id : undefined"
        direction="column"
        gap="small"
        class="planning-epic-summary"
        :data-epic="epic.code"
      >
        <Flex align="center" gap="small">
          <TypeGlyph ticket-type="epic" />
          <HighlightedText :id="`${id}-code`" :parts="marked(epic.code)" class="planning-epic-code" />
        </Flex>
        <HighlightedText :id="`${id}-title`" :parts="marked(epic.title)" class="planning-epic-title" />
        <ProgressBar :model-value="p.percent" color="success" aria-hidden="true" />
        <Block tag="span" class="planning-epic-counts">
          <Block tag="span" class="planning-epic-counts-number">{{ p.done }}</Block>
          of {{ count(p.total, 'ticket') }} done,
          <Block tag="span" class="planning-epic-counts-number">{{ p.donePoints }}</Block>
          of {{ count(p.totalPoints, 'point') }}
        </Block>
      </Flex>
      <Button
        icon
        size="x-small"
        data-epic-pick
        :tabindex="tabbable ? 0 : -1"
        class="planning-epic-pick"
        :active="picked"
        :aria-label="`${funnelText}: ${epic.code}`"
        :title="funnelText"
        @click.stop="emit('pick')"
      >
        <IconFunnel />
      </Button>
    </Flex>
    <Block v-if="expanded" :id="id" class="planning-epic-body">
      <PlanningEpicTickets :epic="epic.code" @pick="emit('open', $event)" />
    </Block>
  </ListItem>
</template>

<style scoped>
.planning-epic {
  margin: 0 0 4px;
}

.planning-epic-head {
  padding: 6px 4px 8px 2px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.planning-epic-head:hover,
.planning-epic-head:focus-within {
  background: var(--hover);
}

.planning-epic-picked > .planning-epic-head {
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
}

/* The icon is 16 px wide, the margin makes its column 28 px */
.planning-epic-chevron {
  margin: 0 6px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}

.planning-epic-expanded > .planning-epic-head .planning-epic-chevron {
  transform: none;
}

.planning-epic-summary {
  flex: 1;
  min-width: 0;
  padding-top: 2px;
  font-size: var(--fs-md);
}

.planning-epic-summary:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 0;
  border-radius: var(--radius-xs);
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

.planning-epic-title :deep(mark) {
  font-weight: 800;
  text-decoration: underline;
  text-decoration-color: var(--accent);
  text-decoration-thickness: 2px;
  text-underline-offset: 2px;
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

.planning-epic-pick {
  flex-shrink: 0;
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease);
}

.planning-epic-head:hover .planning-epic-pick,
.planning-epic-head:focus-within .planning-epic-pick,
.planning-epic-picked .planning-epic-pick {
  opacity: 1;
}

.planning-epic-picked .planning-epic-pick {
  color: var(--accent);
}

.planning-epic-body {
  padding: 0 0 6px 30px;
}

@media (prefers-reduced-motion: reduce) {
  .planning-epic-chevron,
  .planning-epic-pick {
    transition: none;
  }
}
</style>
