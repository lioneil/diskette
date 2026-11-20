<script setup>
import Block from '@/components/containers/Block.vue';
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/display/Kbd.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import PlanningEpicsButton from '@/components/planning/PlanningEpicsButton.vue';
import PlanningToolbar from '@/components/planning/PlanningToolbar.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';

/**
 * The Planning page's header: its title, a magnifier that opens the filter field over the header, the filter and sort
 * menus, the Epics button where the card has no room beside the lists, and Plan a sprint. Narrower than 1200 px the
 * menus take a second line, and at 760 px and narrower Plan a sprint and the menus share that line.
 */
const props = defineProps({
  /** The page's state: `loading`, `error`, `empty` or `ready`. The search button shows only when it is `ready`. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
  /** Whether the Epics sheet is open. */
  epicsOpen: { type: Boolean, default: false },
});

/**
 * The Epics button was pressed.
 *
 * @type {(e: 'epics') => void}
 */
const emit = defineEmits(['epics']);

const { text } = usePlanningFilter();
const { canWrite } = useMeta();
const { open: planSprint } = useSprintDialog();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <PageHeader sticky wrap>
    <SearchHeader
      v-model="text"
      data-planning-search
      label="Filter by code or title"
      shortcut="/"
      wrap
      :hide-button="props.state !== 'ready'"
    >
      <PageHeaderTitle>Planning</PageHeaderTitle>
      <template #append>
        <PlanningToolbar
          class="planning-header-toolbar"
          :disabled="props.state === 'empty' || props.state === 'error'"
        />
        <PlanningEpicsButton :open="props.epicsOpen" :disabled="props.state === 'error'" @click="emit('epics')" />
        <Block aria-hidden="true" class="planning-header-break" />
        <Button
          v-if="canWrite"
          class="planning-header-plan"
          color="primary"
          variant="solid"
          aria-keyshortcuts="N"
          @click="planSprint()"
        >
          <IconPlus size="default" />
          Plan a sprint
          <Kbd v-if="!isPhone" inverse aria-hidden="true" class="planning-header-key">N</Kbd>
        </Button>
      </template>
    </SearchHeader>
  </PageHeader>
</template>

<style scoped>
.planning-header-plan {
  height: 32px;
  box-sizing: border-box;
}

/* The tools take the room they need and shrink when the row is short; the search header's spacer takes the free space,
   so the magnifier is just before the menus. Short of room the menus scroll sideways. */
.planning-header-toolbar {
  flex: 0 1 auto;
  min-width: 0;
}

.planning-header-key {
  margin-left: var(--space-0-5);
}

/* Only a phone-width header breaks its line here */
.planning-header-break {
  display: none;
}

/* When the main area is narrow the menus take a second line, pushed right; the title, the magnifier, Epics and Plan a
   sprint keep the first. The space above the menus and the 8 px between the lines make the lines 12 px apart. */
@container main (width < 1200px) {
  .planning-header-toolbar {
    order: 3;
    flex: 1 1 100%;
    margin-top: var(--space-1);
  }
}

/* At 760 px and narrower the lines are fixed: the title, the magnifier and Epics, then Plan a sprint and the menus. The
   break takes a line of its own, which adds a second 8 px gap; the controls of the second line pull up by 4 px, which
   leaves the lines 12 px apart. */
@media (max-width: 760px) {
  .planning-header-break {
    display: block;
    order: 1;
    flex: 0 0 100%;
    height: 0;
  }

  .planning-header-plan {
    order: 2;
    margin-top: calc(-1 * var(--space-1));
  }

  .planning-header-toolbar {
    order: 3;
    flex: 0 0 auto;
    margin: calc(-1 * var(--space-1)) 0 0 auto;
  }
}
</style>
