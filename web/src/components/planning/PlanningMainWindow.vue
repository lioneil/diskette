<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/display/Kbd.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';
import BacklogGroup from '@/components/planning/BacklogGroup.vue';
import PlanningEpics from '@/components/planning/PlanningEpics.vue';
import PlanningEpicsButton from '@/components/planning/PlanningEpicsButton.vue';
import PlanningEpicsSheet from '@/components/planning/PlanningEpicsSheet.vue';
import PlanningRowMenu from '@/components/planning/PlanningRowMenu.vue';
import PlanningSortedNote from '@/components/planning/PlanningSortedNote.vue';
import PlanningToolbar from '@/components/planning/PlanningToolbar.vue';
import SprintGroup from '@/components/planning/SprintGroup.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import PageHeaderTitle from '@/components/shells/PageHeaderTitle.vue';
import SearchHeader from '@/components/shells/SearchHeader.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import Badge from '@/components/feedback/Badge.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanning } from '@/composables/usePlanning.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningEpicsLayout } from '@/composables/usePlanningEpicsLayout.js';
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
 * collapsed group at the bottom, and the loading, error and empty states, with the Epics card beside them. Where the
 * main area is too narrow for the card, an Epics button in the header opens it as a sheet. The ticket drawer opens over
 * the page.
 */

const { state, reload } = usePlanning();
const { isWorking, retry } = useRetryButton(reload);
const { canWrite } = useMeta();
const { open: planSprint } = useSprintDialog();
const { active, planned, closed } = usePlanningGroups();
const { closedOpen, toggleClosed } = usePlanningCollapse();
const { onKeydown, onFocusin } = usePlanningNavigation();
const { onMoveKey } = usePlanningRowMoves();
const { text } = usePlanningFilter();
usePlanningFilterAnnouncement();

const { code, close, open } = useTicketRoute();
const isPhone = useMediaQuery('(max-width: 760px)');
const { sheetOpen, openSheet, onSheetClose, onSheetNew } = usePlanningEpicsLayout();
</script>

<template>
  <Block
    class="planning-main-window"
    :inert="sheetOpen"
    @keydown.capture="onMoveKey"
    @keydown="onKeydown"
    @focusin="onFocusin"
  >
    <PageHeader sticky wrap>
      <SearchHeader
        v-model="text"
        class="planning-main-window-search"
        data-planning-search
        label="Filter by code or title"
        shortcut="/"
        wrap
        :hide-button="state !== 'ready'"
      >
        <PageHeaderTitle>Planning</PageHeaderTitle>
        <template #append>
          <PlanningToolbar class="planning-main-window-toolbar" :disabled="state === 'empty' || state === 'error'" />
          <PlanningEpicsButton :open="sheetOpen" :disabled="state === 'error'" @click="openSheet()" />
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
        </template>
      </SearchHeader>
    </PageHeader>
    <Block class="planning-main-window-page">
      <Block class="planning-main-window-column">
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
      <Block class="planning-main-window-side">
        <PlanningEpics :state="state" @retry="retry" @open="open" />
      </Block>
    </Block>
  </Block>

  <PlanningRowMenu />

  <PlanningEpicsSheet
    :open="sheetOpen"
    :state="state"
    :phone="isPhone"
    @close="onSheetClose"
    @new="onSheetNew"
    @retry="retry"
    @open="open"
  />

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
  /* The card beside the lists is as tall as this scroller, so its height is measured here */
  container: planning / size;
  /* The bar's measured height for a writer, closed: one line from 1200 px, two lines under it, and a phone's two */
  --planning-main-window-header: 55px;
  scroll-padding-top: var(--planning-main-window-header);
}

.planning-main-window-plan {
  height: 32px;
  box-sizing: border-box;
}

/* The tools take the room they need and shrink when the row is short; the search header's spacer takes the free space,
   so the magnifier is just before the menus. Short of room the menus scroll sideways. */
.planning-main-window-toolbar {
  flex: 0 1 auto;
  min-width: 0;
}

.planning-main-window-key {
  margin-left: 2px;
}

.planning-main-window-page {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 24px;
  max-width: 1268px;
  margin: 0 auto;
  padding: 16px 22px 40px;
  box-sizing: border-box;
}

.planning-main-window-column {
  flex: 1 1 0;
  min-width: 0;
  max-width: 880px;
}

/* The card stays under the bar while the lists scroll, and its list scrolls inside it when it is taller than the area */
.planning-main-window-side {
  display: flex;
  flex: 0 0 320px;
  width: 320px;
  position: sticky;
  top: calc(var(--planning-main-window-header) + 16px);
  max-height: calc(100cqh - var(--planning-main-window-header) - 32px);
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

/* When the main area is narrow the toolbar takes a second line, pushed right; the title, the magnifier, Epics and Plan
   a sprint keep the first. Open, the field is one line. */
@container main (width < 1200px) {
  .planning-main-window {
    --planning-main-window-header: 97px;
  }

  /* The 4 px above the toolbar's line make the closed bar's lines 12 px apart, with the 8 px between them */
  .planning-main-window-toolbar {
    order: 3;
    flex: 1 1 100%;
    margin-top: 4px;
  }
}

/* Open, the field is the one line of the bar */
@container main (width < 1200px) {
  .planning-main-window:has(.planning-main-window-search[data-open]) {
    --planning-main-window-header: 55px;
  }
}

/* Narrower than the card and the lists side by side, the card is the Epics button's sheet */
@container main (width < 1024px) {
  .planning-main-window-side {
    display: none;
  }
}

@media (max-width: 760px) {
  /* The bar is two lines tall here: the title, the magnifier and Epics over Plan a sprint and Filter and sort */
  .planning-main-window {
    --planning-main-window-header: 109px;
  }

  .planning-main-window-toolbar {
    flex: 0 0 auto;
    margin: 2px 0 2px auto;
  }

  .planning-main-window:has(.planning-main-window-search[data-open]) {
    --planning-main-window-header: 61px;
  }

  .planning-main-window-page {
    padding: 16px 16px 32px;
  }
}
</style>
