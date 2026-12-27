<script setup>
import { toRef, useId, useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import ModalHeader from '@/components/containers/ModalHeader.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useEscapeClose } from '@/composables/useEscapeClose.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';
import { useModal } from '@/composables/useModal.js';
import { useModalSize } from '@/composables/useModalSize.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';

/**
 * A modal dialog over a scrim: Escape, a press on the scrim and the close button all emit close, and Tab stays
 * inside. A title draws the header and labels the dialog; without one, `aria-label` does. `class` and `style` go to
 * the scrim; every other attribute, such as `aria-describedby`, goes to the dialog. The default slot takes
 * `ModalHeader`, `ModalBody` and `ModalFooter`.
 */
const props = defineProps({
  /** The heading of the dialog, which also labels it. */
  title: { type: String, default: '' },
  /** Extra classes for the dialog element. */
  contentClass: { type: [String, Array], default: '' },
  /** The widest the dialog grows: a number of pixels, a unitless string of pixels or a CSS length. Unset, it is 480px. */
  maxWidth: { type: [Number, String], default: undefined },
  /** The tallest the dialog grows: a number of pixels, a unitless string of pixels or a CSS length. Unset, it is the window less 40px. */
  maxHeight: { type: [Number, String], default: undefined },
  /** Whether the header shows a close button; a confirm hides it, and Escape and its Cancel button still close it. */
  closable: { type: Boolean, default: true },
  /** Focus the close button when the dialog opens, for a dialog with nothing else to focus. */
  autofocusClose: { type: Boolean, default: false },
  /** On a phone the dialog is a sheet that rises from the bottom edge; sheet false keeps it a floating dialog. */
  sheet: { type: Boolean, default: true },
  /** Whether the parts run edge to edge, each with its own padding, for a dialog that draws its own regions. */
  flush: { type: Boolean, default: true },
  /** Where the dialog sits in the window: the center, or hung from the top edge like a command palette. */
  location: {
    type: /** @type {import('vue').PropType<'center' | 'top'>} */ (String),
    default: 'center',
  },
});
/** @type {{(e: 'close'): void}} */
const emit = defineEmits(['close']);
defineOptions({ inheritAttrs: false });
const { rootAttrs, elementAttrs } = useSplitAttrs();
const dialog = useTemplateRef('dialog');
const titleId = useId();

const sizeStyle = useModalSize({ maxWidth: toRef(props, 'maxWidth'), maxHeight: toRef(props, 'maxHeight') });

useModal({
  close: emit.bind(null, 'close'),
  closable: toRef(props, 'closable'),
  autofocusClose: toRef(props, 'autofocusClose'),
  flush: toRef(props, 'flush'),
  titleId,
});
useEscapeClose(() => emit('close'));
useFocusTrap(useComponentElement(dialog), true);
</script>

<template>
  <Flex
    :align="location === 'top' ? 'start' : 'center'"
    :class="['modal-scrim', { 'modal-scrim-sheet': sheet, 'modal-scrim-top': location === 'top' }]"
    gap="none"
    v-bind="rootAttrs"
    justify="center"
    @mousedown.self.prevent="emit('close')"
  >
    <Sheet
      v-bind="elementAttrs"
      ref="dialog"
      :aria-labelledby="title ? titleId : undefined"
      :class="['modal', { flushed: flush }, contentClass]"
      :style="sizeStyle"
      aria-modal="true"
      border
      border-color="strong"
      elevation="dialog"
      role="dialog"
      rounded="dialog"
      tag="section"
    >
      <Flex class="modal-content" direction="column" gap="none">
        <ModalHeader v-if="title" :title="title" />
        <slot />
      </Flex>
    </Sheet>
  </Flex>
</template>

<style scoped>
.modal-scrim {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  padding: 20px;
  background: var(--scrim);
  animation: fade var(--dur) var(--ease);
}

.modal {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  width: 100%;
  max-width: var(--modal-max-width, 480px);
  --modal-cap: var(--modal-max-height, calc(100dvh - 40px));
  max-height: var(--modal-cap);
  animation: rise var(--dur) var(--ease-out);
}

/* The content carries the padding and the dialog's height cap less the dialog's 2px of border, so a body scrolls inside it */
.modal-content {
  box-sizing: border-box;
  max-height: calc(var(--modal-cap) - 2px);
  min-height: 0;
  padding: 20px 22px 22px;
}

.modal.flushed {
  overflow: hidden;
}

.modal.flushed > .modal-content {
  padding: 0;
}

/* A dialog hung from the top edge, such as a command palette */
.modal-scrim-top {
  padding: 7px 12px 12px;
  background: var(--scrim-light);
}

.modal-scrim-top .modal {
  animation: pop-in var(--dur-fast) var(--ease-out);
  transform-origin: top center;
}

/* Enter and leave. Vue keeps a leaving element in the page until its animation ends. */
.modal-scrim.fade-transition-leaving {
  animation: fade-out 130ms var(--ease) forwards;
}

.modal-scrim.fade-transition-leaving .modal {
  animation: sink 130ms var(--ease) forwards;
}

@media (max-width: 760px) {
  .modal-scrim-top {
    padding: 6px 6px 12px;
  }

  /* The phone bottom sheet: the dialog fills the width and sits on the bottom edge, clear of the home indicator */
  .modal-scrim-sheet {
    align-items: flex-end;
    padding: 0;
  }

  .modal-scrim-sheet .modal {
    max-width: none;
    --modal-cap: 90dvh;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    animation: sheet-in var(--dur) var(--ease-out);
  }

  .modal-scrim-sheet .modal-content {
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
  }

  .modal-scrim-sheet .modal.flushed > .modal-content {
    padding: 0 0 env(safe-area-inset-bottom);
  }

  .modal-scrim-sheet.fade-transition-leaving .modal {
    animation: sheet-out 140ms var(--ease) forwards;
  }
}

@media (prefers-reduced-motion: reduce) {
  .modal-scrim,
  .modal-scrim .modal {
    animation: none !important;
  }
}
</style>
