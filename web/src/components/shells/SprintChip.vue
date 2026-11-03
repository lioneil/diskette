<script setup>
import { useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Scrim from '@/components/shells/Scrim.vue';
import SprintDetails from '@/components/shells/SprintDetails.vue';
import { useSprintChip } from '@/composables/useSprintChip.js';

/**
 * The app bar's chip for the active sprint: its name, done over scope points and days left. It opens the sprint's
 * details in a popover on the chip, or in a bottom sheet over a scrim on a phone, and is accented while the board
 * shows only the sprint's tickets. Nothing shows without an active sprint.
 */

/** @type {import('vue').ShallowRef<Object | null>} */
const chip = useTemplateRef('chip');
/** @type {import('vue').ShallowRef<HTMLElement | null>} */
const panel = useTemplateRef('panel');

const { active, days, label, filtering, isOpen, isPhone, pos, toggle, close, leave, keydown } = useSprintChip(
  chip,
  panel,
);
</script>

<template>
  <template v-if="active">
    <Button
      ref="chip"
      variant="bare"
      :class="['chip', 'selectable', 'dk-sprint-chip', { filtering, late: days.late }]"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? 'sprint-details' : undefined"
      :aria-label="label"
      @click="toggle()"
    >
      <IconTimer />
      <span class="dk-sprint-name">{{ active.code }}</span>
      <span>{{ active.done_points }}/{{ active.scope_points }}</span>
      <span v-if="days.short" class="dk-sprint-days">{{ days.short }}</span>
    </Button>
    <Teleport to="body">
      <template v-if="isOpen">
        <div
          v-if="!isPhone"
          id="sprint-details"
          ref="panel"
          :class="['popover', 'dk-sprint-popover', { above: pos.above }]"
          role="dialog"
          :aria-label="`Sprint ${active.name}`"
          :style="{ top: `${pos.top}px`, left: `${pos.left}px`, '--arrow': `${pos.arrow}px` }"
          @keydown="keydown"
          @focusout="leave"
        >
          <span class="arrow" aria-hidden="true"></span>
          <SprintDetails :sprint="active" :days="days" />
        </div>
        <template v-else>
          <Scrim @close="close(true)" />
          <div
            id="sprint-details"
            ref="panel"
            class="dk-sprint-sheet"
            role="dialog"
            aria-modal="true"
            :aria-label="`Sprint ${active.name}`"
          >
            <div class="grabber" aria-hidden="true"></div>
            <SprintDetails :sprint="active" :days="days" />
          </div>
        </template>
      </template>
    </Teleport>
  </template>
</template>

<style scoped>
.dk-sprint-chip {
  margin-right: 6px;
  padding: 0 10px 0 8px;
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dk-sprint-chip .i {
  width: 15px;
  height: 15px;
  color: var(--text-dim);
}
.dk-sprint-days {
  color: var(--text-dim);
  font-weight: 400;
}
.dk-sprint-chip[aria-expanded='true'] {
  border-color: var(--accent);
}
.dk-sprint-chip.filtering {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}
.dk-sprint-chip.filtering .i,
.dk-sprint-chip.filtering .dk-sprint-days {
  color: inherit;
}
.dk-sprint-chip.late .dk-sprint-days {
  color: var(--warning);
  font-weight: 600;
}
.dk-sprint-chip:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

/* The popover is placed by script on the chip. Its arrow stays on the chip, and flips under it when the popover
   opens above. */
.dk-sprint-popover {
  width: 312px;
  padding: 16px;
  overflow: visible;
  animation: dk-pop-in var(--dur) var(--ease-out);
}
.dk-sprint-popover .arrow {
  left: var(--arrow, 50%);
}
.dk-sprint-popover.above .arrow {
  top: 100%;
  transform: translate(-50%, -50%) rotate(225deg);
}

/* On a phone the same details rise as a bottom sheet over the scrim */
.dk-sprint-sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--z-sheet);
  padding: 0 18px calc(16px + env(safe-area-inset-bottom));
  background: var(--surface);
  border-top: 1px solid var(--border);
  border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
  animation: dk-sheet-in var(--dur-slow) var(--ease-out);
}
.dk-sprint-sheet .grabber {
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: var(--border-strong);
  margin: 8px auto 14px;
}

@media (max-width: 760px) {
  .dk-sprint-chip {
    margin-right: 2px;
    padding: 0 8px;
  }
  .dk-sprint-name {
    display: none;
  }
}
</style>
