<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/controls/Kbd.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import SkeletonLines from '@/components/controls/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';
import BacklogGroup from '@/components/planning/BacklogGroup.vue';
import PlanningRowMenu from '@/components/planning/PlanningRowMenu.vue';
import SprintGroup from '@/components/planning/SprintGroup.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanning } from '@/composables/usePlanning.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningFilterAnnouncement } from '@/composables/usePlanningFilterAnnouncement.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningNavigation } from '@/composables/usePlanningNavigation.js';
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
</script>

<template>
  <div class="dk-planning" @keydown.capture="onMoveKey" @keydown="onKeydown" @focusin="onFocusin">
    <PageHeader class="dk-planning-header" title="Planning" width="container" sticky>
      <SearchInput
        v-if="state !== 'error' && state !== 'empty'"
        v-model="text"
        clearable
        label="Filter tickets"
        placeholder="Filter by code or title"
        :disabled="state === 'loading'"
        @keydown="onFieldKeydown"
      />
      <Button v-if="canWrite" class="dk-planning-plan" variant="primary" @click="planSprint()">
        <IconPlus class="s16" /> Plan a sprint <Kbd>N</Kbd>
      </Button>
    </PageHeader>
    <div class="dk-planning-page">
      <ul v-if="state === 'loading'" class="dk-planning-list" aria-busy="true" aria-label="Loading the planning page">
        <li v-for="n in 3" :key="n" class="card dk-planning-skeleton" aria-hidden="true">
          <SkeletonLines title :widths="['', '100%', '100%', '100%']" />
        </li>
      </ul>

      <div v-else-if="state === 'error'" class="empty dk-planning-error" role="alert">
        <div class="dk-planning-art"><IllustrationServerError /></div>
        <p>Cannot load the sprints.</p>
        <div class="actions">
          <Button variant="outline" :disabled="isWorking" :aria-busy="isWorking" @click="retry">Retry</Button>
        </div>
      </div>

      <div v-else-if="state === 'empty'" class="empty">
        <div class="dk-planning-art"><IllustrationSprints /></div>
        <template v-if="canWrite">
          <p>No sprints yet.</p>
          <div class="actions">
            <Button variant="primary" size="" @click="planSprint()"><IconPlus class="s16" /> Plan a sprint</Button>
          </div>
        </template>
        <p v-else>No sprints yet. Plan one with <code>diskette sprint new</code>.</p>
      </div>

      <template v-else>
        <ul class="dk-planning-list" aria-label="Active and planned sprints, and the backlog">
          <li v-if="active"><SprintGroup :sprint="active" /></li>
          <li v-for="s in planned" :key="s.code"><SprintGroup :sprint="s" /></li>
          <li><BacklogGroup /></li>
        </ul>
        <h2 v-if="closed.length" class="dk-planning-closed-head">
          <Button
            variant="bare"
            class="dk-planning-closed-toggle"
            :aria-expanded="closedOpen"
            aria-controls="planning-closed"
            @click="toggleClosed"
          >
            <IconChevronDown /> Closed sprints <span class="badge">{{ closed.length }}</span>
          </Button>
        </h2>
        <ul
          v-if="closed.length && closedOpen"
          id="planning-closed"
          class="dk-planning-list dk-planning-closed"
          aria-label="Closed sprints"
        >
          <li v-for="s in closed" :key="s.code"><SprintGroup :sprint="s" closed /></li>
        </ul>
      </template>
    </div>
  </div>

  <PlanningRowMenu />

  <Teleport to="#dk-overlays" defer>
    <div v-if="code" class="dk-planning-scrim" aria-hidden="true" @click="close"></div>
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-planning-plan {
  height: 32px;
  box-sizing: border-box;
}
/* The field is pushed to the right of the bar, before Plan a sprint */
.dk-planning-header .dk-filter-text.field-text {
  flex: 0 1 240px;
  width: auto;
  min-width: 120px;
  margin-left: auto;
  height: 32px;
  box-sizing: border-box;
}
.dk-planning-header .dk-filter-text :deep(input) {
  align-self: stretch;
  padding-top: 0;
  padding-bottom: 0;
}
.dk-planning-header .dk-filter-text :deep(input:disabled) {
  cursor: not-allowed;
}
.dk-planning-header .dk-filter-text:has(input:disabled) {
  opacity: 0.6;
}
.dk-planning-plan .kbd {
  margin-left: 2px;
  border-color: transparent;
  background: rgba(255, 255, 255, 0.18);
  color: inherit;
}
@media (max-width: 760px) {
  .dk-planning-plan .kbd {
    display: none;
  }
  /* Title and Plan a sprint share the first line; the field takes the second */
  .dk-planning-header :deep(.dk-page-header-row) {
    flex-wrap: wrap;
  }
  .dk-planning-plan {
    order: 2;
    margin-left: auto;
  }
  .dk-planning-header .dk-filter-text.field-text {
    order: 3;
    flex: 1 1 100%;
    margin: 0;
    height: 36px;
  }
  .dk-planning-header .dk-filter-text :deep(input) {
    font-size: 16px;
  }
}
.dk-planning {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  /* Both values follow the bar's measured height for a writer: one line, and two lines on a phone */
  scroll-padding-top: 55px;
}
.dk-planning-page {
  max-width: 880px;
  margin: 0 auto;
  padding: 16px 22px 40px;
  box-sizing: border-box;
}
.dk-planning-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  list-style: none;
  margin: 0;
  padding: 0;
}
.dk-planning-skeleton {
  padding: 16px;
}
.dk-planning-closed-head {
  margin: 16px 0 0;
  font-size: inherit;
  font-family: var(--font-sans);
}
.dk-planning-closed-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 6px 4px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text-dim);
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  cursor: pointer;
}
.dk-planning-closed-toggle:hover {
  background: var(--hover);
  color: var(--text);
}
.dk-planning-closed-toggle:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
.dk-planning-closed-toggle .i {
  width: 14px;
  height: 14px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}
.dk-planning-closed-toggle[aria-expanded='true'] .i {
  transform: none;
}
.dk-planning-closed-toggle .badge {
  font-family: var(--font-sans);
}
.dk-planning-closed {
  margin-top: 12px;
}

/* The empty and error states hold an illustration over a plain paragraph. Its two tones follow the text and the accent,
   and the error state draws the accent in the danger color. */
.dk-planning-art :deep(.dk-fi) {
  display: inline-flex;
  width: 96px;
  height: 96px;
  margin-bottom: 4px;
}
.dk-planning-art :deep(.ink) {
  fill: currentColor;
}
.dk-planning-art :deep(.tint) {
  fill: var(--accent);
}
.dk-planning-error :deep(.tint) {
  fill: var(--error);
}
.empty code {
  padding: 1px 5px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface-2);
  font-family: var(--font-mono);
  font-size: 0.92em;
}

/* The ticket drawer slides over the page, above a clear scrim that keeps the page at full brightness */
.dk-planning-scrim {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: transparent;
}

@media (max-width: 760px) {
  /* The bar is two lines tall here, the title and Plan a sprint over the field; see the value above */
  .dk-planning {
    scroll-padding-top: 97px;
  }
  .dk-planning-page {
    padding: 16px 16px 32px;
  }
  .dk-planning-scrim {
    position: fixed;
    z-index: calc(var(--z-sheet) - 1);
  }
}
</style>
