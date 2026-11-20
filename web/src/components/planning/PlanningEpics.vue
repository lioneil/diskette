<script setup>
import { computed, toRef, useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import PlanningEpic from '@/components/planning/PlanningEpic.vue';
import PlanningEpicMenu from '@/components/planning/PlanningEpicMenu.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';
import { usePlanningEpicMenu } from '@/composables/usePlanningEpicMenu.js';
import { usePlanningEpicsAnnouncement } from '@/composables/usePlanningEpicsAnnouncement.js';
import { usePlanningEpicsNavigation } from '@/composables/usePlanningEpicsNavigation.js';
import { usePlanningEpicsOpen } from '@/composables/usePlanningEpicsOpen.js';
import { usePlanningEpicsSearchHeader } from '@/composables/usePlanningEpicsSearchHeader.js';
import { useRetryButton } from '@/composables/useRetryButton.js';

/**
 * The Epics card of the Planning page, and the body of its sheets: a header row with the title, the number of epics, a
 * search button that opens a search field over the header, and the New epic button, and under it a list of the open epics, the Done heading with the done ones, and the loading,
 * error and empty states. The scroll area scrolls on its own. In a sheet the card draws no border or radius. Each epic
 * has an actions menu, which the card holds once and opens for the epic that asks.
 */
const props = defineProps({
  /** The page's state: `loading`, `error`, `empty` (no sprint, the card still shows) or `ready`. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
  /**
   * Whether the card is the body of a sheet: no border or radius, no landmark, the New epic button asks the sheet to
   * open it, and the `actions` slot follows that button.
   */
  sheet: { type: Boolean, default: false },
});

/**
 * Retry was pressed in the error state, an epic was picked, or New epic was pressed in a sheet.
 *
 * @type {{ (e: 'retry'): void, (e: 'open', code: string): void, (e: 'new'): void }}
 */
const emit = defineEmits(['retry', 'open', 'new']);

const id = useId();
const { open, done, epics, doneShown, toggleDone, none, noMatch, query } = usePlanningEpics();
const { isTabbable, onKeydown, onFocusin } = usePlanningEpicsNavigation();
const { onOpen, onNew } = usePlanningEpicsOpen(props, emit);
const menu = useTemplateRef('menu');
const card = useTemplateRef('card');
const root = useComponentElement(card);
const { items, pick, current, showFor, toggleFor, isOpenFor } = usePlanningEpicMenu({
  menu,
  root,
  sheet: toRef(props, 'sheet'),
  onOpen,
});
const header = useTemplateRef('header');
const searchable = computed(() => (props.state === 'ready' || props.state === 'empty') && !none.value);
usePlanningEpicsAnnouncement();
const { onHeaderKeydown } = usePlanningEpicsSearchHeader({ sheet: toRef(props, 'sheet'), searchable, header, root });
const { canWrite } = useMeta();
const { isWorking, retry } = useRetryButton(() => emit('retry'));
</script>

<template>
  <Sheet
    ref="card"
    :tag="props.sheet ? 'div' : 'aside'"
    :border="!props.sheet"
    :rounded="props.sheet ? 'none' : 'default'"
    :aria-label="props.sheet ? undefined : 'Epics'"
    :aria-busy="props.state === 'loading'"
    class="planning-epics"
  >
    <Flex align="center" gap="small" class="planning-epics-header" @keydown="onHeaderKeydown">
      <SearchHeader ref="header" v-model="query" label="Search epics" shortcut="Shift+F" :hide-button="!searchable">
        <h2 class="planning-epics-title">Epics</h2>
        <Badge v-if="props.state !== 'loading' && props.state !== 'error'" data-epics-count>{{
          String(epics.length)
        }}</Badge>
        <template #append>
          <Button
            v-if="canWrite && props.state !== 'loading' && props.state !== 'error'"
            icon
            aria-label="New epic"
            aria-keyshortcuts="Shift+N"
            title="New epic"
            data-epics-new
            @click="onNew"
          >
            <IconPlus size="default" />
          </Button>
        </template>
      </SearchHeader>
      <slot name="actions" />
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
      <EmptyMessage v-else-if="noMatch" centered>No epics match</EmptyMessage>
      <Block v-else @keydown="onKeydown" @focusin="onFocusin">
        <List role="list" aria-label="Epics" gap="x-small" data-epic-list>
          <PlanningEpic
            v-for="e in open"
            :key="e.code"
            :epic="e"
            :tabbable="isTabbable(e.code)"
            :menu-open="isOpenFor(e.code)"
            @open="onOpen"
            @menu="showFor"
            @toggle-menu="toggleFor"
          />
        </List>
        <Button
          v-if="done.length"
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
        <List v-if="done.length && doneShown" :id="id" role="list" aria-label="Done epics" gap="x-small" data-epic-list>
          <PlanningEpic
            v-for="e in done"
            :key="e.code"
            :epic="e"
            :tabbable="isTabbable(e.code)"
            :menu-open="isOpenFor(e.code)"
            @open="onOpen"
            @menu="showFor"
            @toggle-menu="toggleFor"
          />
        </List>
      </Block>
    </Block>
    <PlanningEpicMenu ref="menu" :items="items(current)" @pick="pick" />
  </Sheet>
</template>

<style scoped>
/* Fills the page's side column or the sheet, and shrinks below its content's width to fit them */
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

.planning-epics-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border-top: 1px solid var(--border);
  padding: 8px;
}

.planning-epics-done {
  margin: 8px 0 0;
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
