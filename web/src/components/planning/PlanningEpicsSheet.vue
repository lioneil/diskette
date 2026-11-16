<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Scrim from '@/components/containers/Scrim.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
import CloseButton from '@/components/controls/CloseButton.vue';
import PlanningEpics from '@/components/planning/PlanningEpics.vue';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';
import { usePlanningEpicsSheet } from '@/composables/usePlanningEpicsSheet.js';

/**
 * The Epics card in a sheet over the Planning page, for a main area too narrow to hold it beside the lists: a side
 * sheet, or a bottom sheet with a grabber on a phone. Tab stays inside it while it is open, and Escape, the scrim and
 * its close button close it.
 */
const props = defineProps({
  /** Whether the sheet is open. */
  open: { type: Boolean, required: true },
  /** The page's state, passed to the card. */
  state: {
    type: /** @type {import('vue').PropType<'loading' | 'error' | 'empty' | 'ready'>} */ (String),
    required: true,
  },
  /** Whether the window is a phone's, 760 px or narrower: a bottom sheet over a dimmed scrim. */
  phone: { type: Boolean, default: false },
});

/**
 * `close` is sent with whether focus goes back to the Epics button, `retry` when Retry was pressed in the card's error
 * state, `new` when its New epic button was pressed, and `open` when an epic of the card was picked, after the sheet
 * asks to close without taking focus.
 *
 * @type {{
 *   (e: 'close', restoreFocus: boolean): void,
 *   (e: 'retry'): void,
 *   (e: 'open', code: string): void,
 *   (e: 'new'): void,
 * }}
 */
const emit = defineEmits(['close', 'retry', 'open', 'new']);

const { noHandles, onKeydown, onOpen, onNew } = usePlanningEpicsSheet(props, emit);
</script>

<template>
  <Teleport to="#overlays" defer>
    <FadeTransition>
      <Scrim v-if="open" :clear="!phone" @close="emit('close', true)" />
    </FadeTransition>
    <FadeTransition>
      <DrawerPanel
        v-if="open"
        ref="panel"
        tag="aside"
        role="dialog"
        aria-modal="true"
        aria-label="Epics"
        label="Resize the Epics sheet"
        :panel="noHandles"
        :handles="false"
        :border="phone ? 't' : 's'"
        :class="['planning-epics-sheet', { 'planning-epics-sheet-phone': phone }]"
        @keydown="onKeydown"
      >
        <SheetGrabber v-if="phone" />
        <PlanningEpics sheet :state="state" @retry="emit('retry')" @open="onOpen" @new="onNew">
          <template #actions>
            <CloseButton data-epics-close label="Close Epics" @click="emit('close', true)" />
          </template>
        </PlanningEpics>
      </DrawerPanel>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.planning-epics-sheet {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(360px, 100%);
  z-index: 3;
  box-shadow: var(--shadow-panel);
}

.planning-epics-sheet.fade-transition-entering {
  animation: planning-epics-sheet-in var(--dur) var(--ease-out);
}

.planning-epics-sheet.fade-transition-leaving {
  animation: planning-epics-sheet-out 140ms var(--ease) forwards;
}

@keyframes planning-epics-sheet-in {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}

@keyframes planning-epics-sheet-out {
  to {
    opacity: 0;
    transform: translateX(24px);
  }
}

.planning-epics-sheet-phone {
  position: fixed;
  top: auto;
  left: 0;
  right: 0;
  bottom: 0;
  width: auto;
  height: 80dvh;
  z-index: var(--z-sheet);
  border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
}

.planning-epics-sheet.planning-epics-sheet-phone.fade-transition-entering {
  animation-name: sheet-in;
}

.planning-epics-sheet.planning-epics-sheet-phone.fade-transition-leaving {
  animation-name: sheet-out;
}
</style>
