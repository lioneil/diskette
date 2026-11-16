<script setup>
import { useId } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import Badge from '@/components/feedback/Badge.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import PlanningEpic from '@/components/planning/PlanningEpic.vue';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';
import { usePlanningEpicsNavigation } from '@/composables/usePlanningEpicsNavigation.js';
import { usePlanningEpicsOpen } from '@/composables/usePlanningEpicsOpen.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useRetryButton } from '@/composables/useRetryButton.js';

/**
 * The Epics card of the Planning page, and the body of its sheets: a header row with the title, the number of epics and
 * the Filter epics field, and under it a tree of the open epics, the Done heading with the done ones, and the loading,
 * error, empty and no-match states. The scroll area scrolls on its own. In a sheet the card draws no border or radius.
 */
const props = defineProps({
  /** The page's state: `loading`, `error`, `empty` (no sprint, the card still shows) or `ready`. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
  /** Whether the card is the body of a sheet: no border or radius, no landmark, and the `actions` slot after the field. */
  sheet: { type: Boolean, default: false },
});

/**
 * Retry was pressed in the error state, or a ticket line of an epic was picked.
 *
 * @type {{ (e: 'retry'): void, (e: 'open', code: string): void }}
 */
const emit = defineEmits(['retry', 'open']);

const id = useId();
const { done, shownOpen, shownDone, text, countText, doneShown, toggleDone, isExpanded, toggle, noMatch, none } =
  usePlanningEpics();
const { isTabbable, onKeydown, onFocusin } = usePlanningEpicsNavigation();
const { onOpen } = usePlanningEpicsOpen(props, emit);
const { filters, toggleEpic } = usePlanningView();
const { isWorking, retry } = useRetryButton(() => emit('retry'));
</script>

<template>
  <Sheet
    :tag="props.sheet ? 'div' : 'aside'"
    :border="!props.sheet"
    :rounded="props.sheet ? 'none' : 'default'"
    :aria-label="props.sheet ? undefined : 'Epics'"
    :aria-busy="props.state === 'loading'"
    class="planning-epics"
  >
    <Flex align="center" gap="none" class="planning-epics-header">
      <h2 class="planning-epics-title">Epics</h2>
      <Badge v-if="props.state !== 'loading' && props.state !== 'error'" class="planning-epics-count">{{
        countText
      }}</Badge>
      <SearchInput
        v-if="props.state !== 'loading' && props.state !== 'error' && !none"
        v-model="text"
        label="Filter epics"
        placeholder="Filter epics"
        clearable
        :shortcut="false"
        class="planning-epics-field"
      />
      <Flex v-if="$slots.actions" gap="none" class="planning-epics-actions">
        <slot name="actions" />
      </Flex>
    </Flex>
    <Block class="planning-epics-scroll">
      <Flex v-if="props.state === 'loading'" direction="column" gap="default" aria-hidden="true">
        <SkeletonLines v-for="n in 3" :key="n" :widths="['100%', '70%']" />
      </Flex>
      <EmptyState v-else-if="props.state === 'error'" text="Cannot load the sprints.">
        <template #actions>
          <Button variant="solid" :disabled="isWorking" :aria-busy="isWorking" @click="retry">Retry</Button>
        </template>
      </EmptyState>
      <EmptyMessage v-else-if="none" centered>No epics yet.</EmptyMessage>
      <EmptyMessage v-else-if="noMatch" centered>No epics match.</EmptyMessage>
      <Block v-else @keydown="onKeydown" @focusin="onFocusin">
        <List role="tree" aria-label="Epics" gap="none">
          <PlanningEpic
            v-for="e in shownOpen"
            :key="e.code"
            :epic="e"
            :tabbable="isTabbable(e.code)"
            :picked="filters.epic.includes(e.code)"
            :expanded="isExpanded(e.code)"
            @toggle="toggle(e.code)"
            @pick="toggleEpic(e.code)"
            @open="onOpen"
          />
        </List>
        <Button
          v-if="shownDone.length"
          variant="ghost"
          size="x-small"
          class="planning-epics-done"
          :aria-expanded="doneShown"
          :aria-controls="id"
          @click="toggleDone"
        >
          <IconChevronDown size="small" />
          Done
          <Badge>{{ done.length }}</Badge>
        </Button>
        <List v-if="shownDone.length && doneShown" :id="id" role="tree" aria-label="Done epics" gap="none">
          <PlanningEpic
            v-for="e in shownDone"
            :key="e.code"
            :epic="e"
            :tabbable="isTabbable(e.code)"
            :picked="filters.epic.includes(e.code)"
            :expanded="isExpanded(e.code)"
            @toggle="toggle(e.code)"
            @pick="toggleEpic(e.code)"
            @open="onOpen"
          />
        </List>
      </Block>
    </Block>
  </Sheet>
</template>

<style scoped>
/* Fills the page's side column or the sheet, and shrinks below its field's own width to fit them */
.planning-epics {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.planning-epics-header {
  padding: 12px 12px 12px 16px;
}

.planning-epics-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
}

.planning-epics-count {
  margin-left: 8px;
}

.planning-epics-field {
  flex: 1 1 auto;
  min-width: 0;
  height: 34px;
  margin-left: 24px;
  box-sizing: border-box;
}

/* The close button of a sheet stays at the right edge, with or without the field, and 8 px from it */
.planning-epics-actions {
  margin-left: auto;
  padding-left: 8px;
}

.planning-epics-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border-top: 1px solid var(--border);
  padding: 8px;
}

.planning-epics-done {
  margin: 8px 0;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--text-dim);
}

.planning-epics-done svg {
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}

.planning-epics-done[aria-expanded='true'] svg {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .planning-epics-done svg {
    transition: none;
  }
}
</style>
