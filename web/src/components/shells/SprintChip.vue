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
 * A button for the active sprint: a timer icon, or a pill with the icon and the sprint's code. Its label and tooltip give the
 * sprint's code, name, done over scope points and days left. It opens the sprint's details in a popover on the button,
 * or in a bottom sheet over a scrim on a phone. Nothing shows without an active sprint.
 */
const props = defineProps({
  /** Draws a pill with the sprint's code after the icon. */
  showCode: { type: Boolean, default: false },
});

/** @type {import('vue').ShallowRef<HTMLElement | { $el: HTMLElement } | null>} */
const chip = useTemplateRef('chip');
const popoverBox = useTemplateRef('popoverBox');
const sheetBox = useTemplateRef('sheetBox');
// The desktop popover and the phone sheet are both components; the composable takes the element.
const panel = computed(() => popoverBox.value?.$el ?? sheetBox.value?.$el ?? null);

const { active, days, label, isOpen, isPhone, pos, toggle, close, leave, keydown } = useSprintChip(chip, panel);
</script>

<template>
  <template v-if="active">
    <Button
      ref="chip"
      :aria-controls="isOpen ? 'sprint-details' : undefined"
      :aria-expanded="isOpen"
      :aria-label="label"
      :class="{ 'sprint-chip-code': props.showCode }"
      :data-sprint-button="!props.showCode || undefined"
      :icon="!props.showCode"
      :rounded="props.showCode ? 'pill' : undefined"
      :title="label"
      :variant="props.showCode ? 'solid' : 'ghost'"
      aria-haspopup="dialog"
      size="x-small"
      @click="toggle()"
    >
      <IconTimer :class="{ 'sprint-chip-icon-late': days.late }" :size="props.showCode ? 'small' : undefined" />
      <template v-if="props.showCode">{{ active.code }}</template>
    </Button>
    <Teleport to="body">
      <template v-if="isOpen">
        <Popover
          v-if="!isPhone"
          id="sprint-details"
          ref="popoverBox"
          :above="pos.above"
          :aria-label="`Sprint ${active.name}`"
          :arrow="pos.arrow"
          :left="pos.left"
          :top="pos.top"
          class="sprint-chip-popover"
          open
          role="dialog"
          @focusout="leave"
          @keydown="keydown"
        >
          <SprintDetails :days="days" :sprint="active" @navigate="close(true)" />
        </Popover>
        <template v-else>
          <Scrim @close="close(true)" />
          <Sheet
            id="sprint-details"
            ref="sheetBox"
            :aria-label="`Sprint ${active.name}`"
            aria-modal="true"
            bg-color="surface"
            border="t"
            class="sprint-chip-sheet"
            role="dialog"
            rounded="dialog"
          >
            <Flex direction="column" gap="large">
              <SheetGrabber />
              <SprintDetails :days="days" :sprint="active" @navigate="close(true)" />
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

/* Tall enough to press */
.sprint-chip-code {
  min-height: 24px;
  font-variant-numeric: tabular-nums;
}
/* The narrowest phones have no room for the icon beside the title, the count and the search button. */
@media (max-width: 340px) {
  .sprint-chip-code > svg {
    display: none;
  }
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
