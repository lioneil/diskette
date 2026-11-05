<script setup>
import { computed, useTemplateRef } from 'vue';
import Popover from '@/components/containers/Popover.vue';
import Button from '@/components/controls/Button.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Scrim from '@/components/containers/Scrim.vue';
import SprintDetails from '@/components/shells/SprintDetails.vue';
import { useSprintChip } from '@/composables/useSprintChip.js';

/**
 * The app bar's button for the active sprint, an icon whose label and tooltip give its code, name, done over scope
 * points and days left. It opens the sprint's details in a popover on the button, or in a bottom sheet over a scrim
 * on a phone, and is accented while the board shows only the sprint's tickets. Nothing shows without an active sprint.
 */

/** @type {import('vue').ShallowRef<HTMLElement | { $el: HTMLElement } | null>} */
const chip = useTemplateRef('chip');
const popoverBox = useTemplateRef('popoverBox');
const sheetBox = useTemplateRef('sheetBox');
// The desktop popover is a component and the phone sheet is an element; the composable takes the element.
const panel = computed(() => popoverBox.value?.$el ?? sheetBox.value ?? null);

const { active, days, label, filtering, isOpen, isPhone, pos, toggle, close, leave, keydown } = useSprintChip(
  chip,
  panel,
);
</script>

<template>
  <template v-if="active">
    <Button
      ref="chip"
      icon
      size="x-small"
      :class="['sprint-chip', { 'sprint-chip-filtering': filtering, 'sprint-chip-late': days.late }]"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? 'sprint-details' : undefined"
      :aria-label="label"
      :title="label"
      @click="toggle()"
    >
      <IconTimer />
    </Button>
    <Teleport to="body">
      <template v-if="isOpen">
        <Popover
          v-if="!isPhone"
          id="sprint-details"
          ref="popoverBox"
          open
          class="dk-sprint-popover"
          role="dialog"
          :aria-label="`Sprint ${active.name}`"
          :top="pos.top"
          :left="pos.left"
          :arrow="pos.arrow"
          :above="pos.above"
          @keydown="keydown"
          @focusout="leave"
        >
          <SprintDetails :sprint="active" :days="days" />
        </Popover>
        <template v-else>
          <Scrim @close="close(true)" />
          <div
            id="sprint-details"
            ref="sheetBox"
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
/* The icon keeps the sprint's state: accented while the board shows only its tickets, warning once it is late. */
.sprint-chip-filtering {
  background: var(--accent-soft);
  color: var(--accent);
}
.sprint-chip-late {
  color: var(--warning);
}

/* The popover is placed by script on the chip, and its arrow stays on the chip. */
.dk-sprint-popover {
  width: 312px;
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
</style>
