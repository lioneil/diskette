<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/display/Kbd.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';
import BacklogGroup from '@/components/planning/BacklogGroup.vue';
import PlanningNoMatch from '@/components/planning/PlanningNoMatch.vue';
import PlanningRowMenu from '@/components/planning/PlanningRowMenu.vue';
import PlanningSortedNote from '@/components/planning/PlanningSortedNote.vue';
import PlanningToolbar from '@/components/planning/PlanningToolbar.vue';
import SprintGroup from '@/components/planning/SprintGroup.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import Badge from '@/components/feedback/Badge.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanning } from '@/composables/usePlanning.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningFilterAnnouncement } from '@/composables/usePlanningFilterAnnouncement.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningNavigation } from '@/composables/usePlanningNavigation.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { useRetryButton } from '@/composables/useRetryButton.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * The Planning page: the active sprint, each planned sprint and the backlog as groups, the closed sprints in a
 * collapsed group at the bottom, and the loading, error and empty states. The ticket drawer opens over it.
 */

const { state, reload } = usePlanning();
const { isWorking, retry } = useRetryButton(reload);
const { canWrite } = useMeta();
const { open: planSprint } = useSprintDialog();
const { active, planned, closed } = usePlanningGroups();
const { closedOpen, toggleClosed } = usePlanningCollapse();
const { onKeydown, onFocusin } = usePlanningNavigation();
const { onMoveKey } = usePlanningRowMoves();
const { text, onFieldKeydown } = usePlanningFilter();
usePlanningFilterAnnouncement();

const { code, close } = useTicketRoute();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Block class="planning-main-window" @keydown.capture="onMoveKey" @keydown="onKeydown" @focusin="onFocusin">
    <PageHeader title="Planning" sticky wrap>
      <SearchInput
        v-if="state !== 'error' && state !== 'empty'"
        v-model="text"
        class="planning-main-window-filter"
        clearable
        label="Filter tickets"
        placeholder="Filter by code or title"
        :disabled="state === 'loading'"
        @keydown="onFieldKeydown"
      />
      <PlanningToolbar v-if="state !== 'error' && state !== 'empty'" class="planning-main-window-toolbar" />
      <Button
        v-if="canWrite"
        class="planning-main-window-plan"
        color="primary"
        variant="solid"
        aria-keyshortcuts="N"
        @click="planSprint()"
      >
        <IconPlus size="default" />
        Plan a sprint
        <Kbd v-if="!isPhone" inverse aria-hidden="true" class="planning-main-window-key">N</Kbd>
      </Button>
    </PageHeader>
    <Block class="planning-main-window-page">
      <List v-if="state === 'loading'" gap="default" aria-busy="true" aria-label="Loading the planning page">
        <ListItem v-for="n in 3" :key="n" aria-hidden="true">
          <Sheet border rounded="default" class="planning-main-window-skeleton">
            <SkeletonLines title :widths="['', '100%', '100%', '100%']" />
          </Sheet>
        </ListItem>
      </List>

      <EmptyState v-else-if="state === 'error'" text="Cannot load the sprints." role="alert">
        <template #art>
          <IllustrationServerError class="planning-main-window-art planning-main-window-art-error" />
        </template>
        <template #actions>
          <Button variant="solid" :disabled="isWorking" :aria-busy="isWorking" @click="retry">Retry</Button>
        </template>
      </EmptyState>

      <EmptyState v-else-if="state === 'empty'" :text="canWrite ? 'No sprints yet.' : undefined">
        <template #art>
          <IllustrationSprints class="planning-main-window-art" />
        </template>
        <template v-if="canWrite" #actions>
          <Button color="primary" variant="solid" @click="planSprint()">
            <IconPlus size="default" />
            Plan a sprint
          </Button>
        </template>
        <template v-else #default>
          No sprints yet. Plan one with
          <Sheet tag="code" bg-color="surface-2" border rounded="x-small" class="planning-main-window-command">
            diskette sprint new
          </Sheet>
        </template>
      </EmptyState>

      <template v-else>
        <PlanningSortedNote />
        <PlanningNoMatch />
        <List gap="default" aria-label="Active and planned sprints, and the backlog">
          <ListItem v-if="active"><SprintGroup :sprint="active" /></ListItem>
          <ListItem v-for="s in planned" :key="s.code"><SprintGroup :sprint="s" /></ListItem>
          <ListItem><BacklogGroup /></ListItem>
        </List>
        <h2 v-if="closed.length" class="planning-main-window-closed-head">
          <Button
            variant="ghost"
            size="x-small"
            class="planning-main-window-closed-toggle"
            :aria-expanded="closedOpen"
            aria-controls="planning-closed"
            @click="toggleClosed"
          >
            <IconChevronDown size="small" />
            Closed sprints
            <Badge>{{ closed.length }}</Badge>
          </Button>
        </h2>
        <List
          v-if="closed.length && closedOpen"
          id="planning-closed"
          gap="default"
          class="planning-main-window-closed"
          aria-label="Closed sprints"
        >
          <ListItem v-for="s in closed" :key="s.code"><SprintGroup :sprint="s" closed /></ListItem>
        </List>
      </template>
    </Block>
  </Block>

  <PlanningRowMenu />

  <Teleport to="#overlays" defer>
    <Scrim v-if="code" clear @close="close" />
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.planning-main-window {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  /* The values follow the bar's measured height for a writer: one line, two lines under 1260 px, and a phone's two */
  scroll-padding-top: 55px;
}

.planning-main-window-plan {
  height: 32px;
  box-sizing: border-box;
}

/* The field is pushed to the right of the bar, before Plan a sprint. The row breaks its lines by the field's smallest
   width, 160 px, and the field grows to 240 px when the line has room. */
.planning-main-window-filter {
  flex: 1 1 160px;
  width: auto;
  min-width: 120px;
  max-width: 240px;
  margin-left: auto;
  height: 32px;
  box-sizing: border-box;
}

/* The toolbar's zero basis keeps the row from breaking a line for it, and max-content stops its growth at its own width, so the free space goes to the search's auto margin and the tools sit on the right; short of room it shrinks and its menus scroll sideways */
.planning-main-window-toolbar {
  flex: 1 1 0;
  min-width: 0;
  max-width: max-content;
}

.planning-main-window-key {
  margin-left: 2px;
}

.planning-main-window-page {
  max-width: 880px;
  margin: 0 auto;
  padding: 16px 22px 40px;
  box-sizing: border-box;
}

.planning-main-window-skeleton {
  padding: 16px;
}

.planning-main-window-closed-head {
  margin: 16px 0 0;
  font-size: inherit;
  font-family: var(--font-sans);
}

.planning-main-window-closed-toggle {
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.planning-main-window-closed-toggle svg {
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}

.planning-main-window-closed-toggle[aria-expanded='true'] svg {
  transform: none;
}

.planning-main-window-closed {
  margin-top: 12px;
}

/* The empty and error states hold an illustration over a plain paragraph. Its two tones follow the text and the accent,
   and the error state draws the accent in the danger color. */
.planning-main-window-art {
  width: 96px;
  height: 96px;
  margin-bottom: 4px;
  --illustration-tint: var(--accent);
}

.planning-main-window-art-error {
  --illustration-tint: var(--error);
}

.planning-main-window-command {
  display: block;
  width: fit-content;
  margin: 8px auto 0;
  padding: 6px 10px;
  font-family: var(--font-mono);
  font-size: 0.92em;
}

/* When the main area is narrow the toolbar takes a second line, pushed right; the title, the field and Plan a sprint
   keep the first */
@container main (width < 1260px) {
  .planning-main-window {
    scroll-padding-top: 95px;
  }

  .planning-main-window-plan {
    order: 2;
  }

  .planning-main-window-toolbar {
    order: 3;
    flex: 1 1 100%;
    max-width: none;
  }
}

@media (max-width: 760px) {
  /* The bar is two lines tall here, the title and Plan a sprint over the field; see the value above */
  .planning-main-window {
    scroll-padding-top: 101px;
  }

  .planning-main-window-toolbar {
    flex: 0 0 auto;
  }

  /* Title and Plan a sprint share the first line; the field takes the second */
  .planning-main-window-plan {
    order: 2;
    margin-left: auto;
  }

  .planning-main-window-filter {
    order: 3;
    flex: 1 1 140px;
    max-width: none;
    margin: 0;
    height: 36px;
  }

  .planning-main-window-page {
    padding: 16px 16px 32px;
  }
}
</style>
