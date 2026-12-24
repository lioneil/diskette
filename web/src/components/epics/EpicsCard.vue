<script setup>
import { computed, toRef, useId, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import Button from '@/components/controls/Button.vue';
import Badge from '@/components/feedback/Badge.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import EpicsItem from '@/components/epics/EpicsItem.vue';
import EpicsMenu from '@/components/epics/EpicsMenu.vue';
import EpicsHeader from '@/components/epics/EpicsHeader.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useEpics } from '@/composables/useEpics.js';
import { useEpicsMenu } from '@/composables/useEpicsMenu.js';
import { useEpicsAnnouncement } from '@/composables/useEpicsAnnouncement.js';
import { useEpicsNavigation } from '@/composables/useEpicsNavigation.js';
import { useEpicsOpen } from '@/composables/useEpicsOpen.js';
import { useEpicsSearchHeader } from '@/composables/useEpicsSearchHeader.js';
import { useRetryButton } from '@/composables/useRetryButton.js';

/**
 * The Epics card of the Planning page, and the body of its sheets: a header row with the title, the number of epics, a
 * search button that opens a search field over the header, and the New epic button, and under it a list of the open
 * epics, the Done heading with the done ones, and the loading, error and empty states. The scroll area scrolls on its
 * own. In a sheet the card draws no border or radius. Each epic has an actions menu, which the card holds once and
 * opens for the epic that asks.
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
const { open, done, epics, doneShown, toggleDone, none, hasNoMatch, query } = useEpics();
const { isTabbable, onKeydown, onFocusin } = useEpicsNavigation();
const { onOpen, onNew } = useEpicsOpen(props, emit);
const menu = useTemplateRef('menu');
const card = useTemplateRef('card');
const root = useComponentElement(card);
const { items, pick, current, showFor, toggleFor, isOpenFor } = useEpicsMenu({
  menu,
  root,
  sheet: toRef(props, 'sheet'),
  onOpen,
});
const epicsHeader = useTemplateRef('header');
const header = computed(() => epicsHeader.value?.search);
const canSearch = computed(() => (props.state === 'ready' || props.state === 'empty') && !none.value);
useEpicsAnnouncement();
const { onHeaderKeydown } = useEpicsSearchHeader({ sheet: toRef(props, 'sheet'), canSearch, header, root });
const { isWorking, retry } = useRetryButton(() => emit('retry'));
</script>

<template>
  <Card
    ref="card"
    :aria-busy="props.state === 'loading'"
    :aria-label="props.sheet ? undefined : 'Epics'"
    :border="!props.sheet"
    :rounded="props.sheet ? 'none' : 'default'"
    :tag="props.sheet ? 'div' : 'aside'"
    class="epics-card"
  >
    <EpicsHeader
      ref="header"
      v-model="query"
      :can-search="canSearch"
      :count="epics.length"
      :state="props.state"
      @keydown="onHeaderKeydown"
      @new="onNew"
    >
      <template #actions><slot name="actions" /></template>
    </EpicsHeader>
    <CardBody class="epics-card-scroll">
      <Flex v-if="props.state === 'loading'" aria-hidden="true" direction="column" gap="default">
        <SkeletonLines v-for="n in 3" :key="n" :widths="['100%', '70%']" />
      </Flex>
      <EmptyState v-else-if="props.state === 'error'" text="Cannot load the sprints.">
        <template #actions>
          <Button :aria-busy="isWorking" :disabled="isWorking" variant="solid" @click="retry">Retry</Button>
        </template>
      </EmptyState>
      <EmptyMessage v-else-if="none" centered>No epics yet.</EmptyMessage>
      <EmptyMessage v-else-if="hasNoMatch" centered>No epics match</EmptyMessage>
      <Block v-else @focusin="onFocusin" @keydown="onKeydown">
        <List aria-label="Epics" data-epic-list gap="x-small" role="list">
          <EpicsItem
            v-for="e in open"
            :key="e.code"
            :epic="e"
            :menu-open="isOpenFor(e.code)"
            :tabbable="isTabbable(e.code)"
            @menu="showFor"
            @open="onOpen"
            @toggle-menu="toggleFor"
          />
        </List>
        <Button
          v-if="done.length"
          :aria-controls="id"
          :aria-expanded="doneShown"
          class="epics-card-done"
          size="x-small"
          variant="ghost"
          @click="toggleDone"
        >
          <IconChevronDown size="small" />
          Done
          <Badge>{{ done.length }}</Badge>
        </Button>
        <List v-if="done.length && doneShown" :id="id" aria-label="Done epics" data-epic-list gap="x-small" role="list">
          <EpicsItem
            v-for="e in done"
            :key="e.code"
            :epic="e"
            :menu-open="isOpenFor(e.code)"
            :tabbable="isTabbable(e.code)"
            @menu="showFor"
            @open="onOpen"
            @toggle-menu="toggleFor"
          />
        </List>
      </Block>
    </CardBody>
    <EpicsMenu ref="menu" :items="items(current)" @pick="pick" />
  </Card>
</template>

<style scoped>
/* Fills the page's side column or the sheet, and shrinks below its content's width to fit them */
.epics-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.epics-card-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border-top: 1px solid var(--border);
  padding: 8px;
}

.epics-card-done {
  margin: 8px 0 0;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--text-dim);
}

.epics-card-done svg {
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}

.epics-card-done[aria-expanded='true'] svg {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .epics-card-done svg {
    transition: none;
  }
}
</style>
