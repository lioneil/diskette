<script setup>
import { computed, useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Popover from '@/components/containers/Popover.vue';
import Button from '@/components/controls/Button.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Scrim from '@/components/containers/Scrim.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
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
// The desktop popover and the phone sheet are both components; the composable takes the element.
const panel = computed(() => popoverBox.value?.$el ?? sheetBox.value?.$el ?? null);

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
      :active="filtering || undefined"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? 'sprint-details' : undefined"
      :aria-label="label"
      :title="label"
      @click="toggle()"
    >
      <IconTimer :class="{ 'sprint-chip-icon-late': days.late }" />
    </Button>
    <Teleport to="body">
      <template v-if="isOpen">
        <Popover
          v-if="!isPhone"
          id="sprint-details"
          ref="popoverBox"
          open
          class="sprint-chip-popover"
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
          <Sheet
            id="sprint-details"
            ref="sheetBox"
            bg-color="surface"
            border="t"
            rounded="dialog"
            class="sprint-chip-sheet"
            role="dialog"
            aria-modal="true"
            :aria-label="`Sprint ${active.name}`"
          >
            <Flex direction="column" gap="large">
              <SheetGrabber />
              <SprintDetails :sprint="active" :days="days" />
            </Flex>
          </Sheet>
        </template>
      </template>
    </Teleport>
  </template>
</template>

<style scoped>
/* The icon shows the sprint's state: warning once the sprint is late. */
.sprint-chip-icon-late {
  color: var(--warning);
}

/* The popover is placed by script on the chip, and its arrow stays on the chip. */
.sprint-chip-popover {
  width: 312px;
}

/* On a phone the same details rise as a bottom sheet over the scrim */
.sprint-chip-sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--z-sheet);
  padding: 0 18px calc(16px + env(safe-area-inset-bottom));
  border-bottom-right-radius: 0;
  border-bottom-left-radius: 0;
  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
  animation: sheet-in var(--dur-slow) var(--ease-out);
}
</style>
