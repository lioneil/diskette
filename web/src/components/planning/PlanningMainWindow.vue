<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import Card from '@/components/containers/Card.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';
import BacklogGroup from '@/components/planning/BacklogGroup.vue';
import EpicsCard from '@/components/epics/EpicsCard.vue';
import EpicsSheet from '@/components/epics/EpicsSheet.vue';
import PlanningHeader from '@/components/planning/PlanningHeader.vue';
import PlanningRowMenu from '@/components/planning/PlanningRowMenu.vue';
import PlanningSelectionBar from '@/components/planning/PlanningSelectionBar.vue';
import PlanningSortedNote from '@/components/planning/PlanningSortedNote.vue';
import SprintGroup from '@/components/planning/SprintGroup.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import Badge from '@/components/feedback/Badge.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanning } from '@/composables/usePlanning.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { useEpicsLayout } from '@/composables/useEpicsLayout.js';
import { usePlanningFilterAnnouncement } from '@/composables/usePlanningFilterAnnouncement.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningNavigation } from '@/composables/usePlanningNavigation.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningSelectionKeys } from '@/composables/usePlanningSelectionKeys.js';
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
const { onKeydown: onSelectKey } = usePlanningSelectionKeys();
const { count, clearOnLeave } = usePlanningSelection();
clearOnLeave();
usePlanningFilterAnnouncement();

const { code, close, open } = useTicketRoute();
const isPhone = useMediaQuery('(max-width: 760px)');
const { sheetOpen, openSheet, onSheetClose, onSheetNew } = useEpicsLayout();
</script>

<template>
  <Block
    class="planning-main-window"
    :inert="sheetOpen"
    @keydown.capture="onMoveKey"
    @keydown="onKeydown"
    @focusin="onFocusin"
  >
    <PlanningHeader :state="state" :epics-open="sheetOpen" @epics="openSheet()" />
    <Block
      :class="['planning-main-window-page', { 'planning-main-window-page-selecting': count > 0 }]"
      @keydown="onSelectKey"
    >
      <Block class="planning-main-window-column">
        <List v-if="state === 'loading'" gap="default" aria-busy="true" aria-label="Loading the planning page">
          <ListItem v-for="n in 3" :key="n" aria-hidden="true">
            <Card class="planning-main-window-skeleton">
              <SkeletonLines title :widths="['', '100%', '100%', '100%']" />
            </Card>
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
        <EpicsCard :state="state" @retry="retry" @open="open" />
      </Block>
    </Block>
  </Block>

  <PlanningRowMenu />
  <PlanningSelectionBar />

  <EpicsSheet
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
  /* The header's measured height for a writer, closed: one line from 1200 px; the rules below set the others */
  --planning-main-window-header: 55px;
  scroll-padding-top: var(--planning-main-window-header);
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

/* The header is one line from 1200 px, two lines under it. Open, the search field is one line. */
@container main (width < 1200px) {
  .planning-main-window {
    --planning-main-window-header: 97px;
  }

  .planning-main-window:has([data-planning-search][data-open]:not([data-closing])) {
    --planning-main-window-header: 55px;
  }
}

/* Narrower than the card and the lists side by side, the card is the Epics button's sheet */
@container main (width < 1024px) {
  .planning-main-window-side {
    display: none;
  }
}

/* At 760 px and narrower the header is two lines: the title, the magnifier and Epics, then Plan a sprint and the
   menus */
@media (max-width: 760px) {
  .planning-main-window {
    --planning-main-window-header: 105px;
  }

  .planning-main-window:has([data-planning-search][data-open]:not([data-closing])) {
    --planning-main-window-header: 57px;
  }

  .planning-main-window-page {
    padding: 16px 16px 32px;
  }
}

/* The icon buttons are taller at 640 px and narrower */
@media (max-width: 640px) {
  .planning-main-window {
    --planning-main-window-header: 109px;
  }

  .planning-main-window:has([data-planning-search][data-open]:not([data-closing])) {
    --planning-main-window-header: 61px;
  }
}

/* While rows are selected the selection bar floats over the page's end, so the last row scrolls up clear of it: the
   bar's offset (20 px), its height (about 50 px) and a margin */
.planning-main-window-page.planning-main-window-page-selecting {
  padding-bottom: calc(var(--space-16) + var(--space-5) + env(safe-area-inset-bottom));
}
</style>
