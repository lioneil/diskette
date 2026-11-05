<script setup>
import { toRef, useId, useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import ModalHeader from '@/components/containers/ModalHeader.vue';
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
  flush: { type: Boolean, default: false },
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
    v-bind="rootAttrs"
    :align="location === 'top' ? 'start' : 'center'"
    justify="center"
    :class="['modal-scrim', { 'modal-scrim-sheet': sheet, 'modal-scrim-top': location === 'top' }]"
    @mousedown.self="emit('close')"
  >
    <Flex
      v-bind="elementAttrs"
      ref="dialog"
      tag="section"
      direction="column"
      :class="['modal', { 'modal-flush': flush }, contentClass]"
      :style="sizeStyle"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="title ? titleId : undefined"
    >
      <ModalHeader v-if="title" :title="title" />
      <slot />
    </Flex>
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
  width: 100%;
  max-width: var(--modal-max-width, 480px);
  max-height: var(--modal-max-height, calc(100dvh - 40px));
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-dialog);
  box-shadow: var(--shadow-dialog);
  padding: 20px 22px 22px;
  animation: rise var(--dur) var(--ease-out);
}

.modal.modal-flush {
  padding: 0;
  overflow: hidden;
}

/* A dialog hung from the top edge, such as a command palette */
.modal-scrim-top {
  padding: 7px 12px 12px;
  background: var(--scrim-light);
}

.modal-scrim-top .modal {
  animation: dk-pop-in var(--dur-fast) var(--ease-out);
  transform-origin: top center;
}

/* Enter and leave. Vue keeps a leaving element in the page until its animation ends. This follows the top rule so the sink wins while the dialog leaves. */
.modal-scrim.dk-leaving {
  animation: dk-fade-out 130ms var(--ease) forwards;
}

.modal-scrim.dk-leaving .modal {
  animation: dk-sink 130ms var(--ease) forwards;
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
    max-height: 90dvh;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
    animation: dk-sheet-in var(--dur) var(--ease-out);
  }

  .modal-scrim-sheet .modal.modal-flush {
    padding: 0;
  }

  .modal-scrim-sheet.dk-leaving .modal {
    animation: dk-sheet-out 140ms var(--ease) forwards;
  }
}

@media (prefers-reduced-motion: reduce) {
  .modal-scrim,
  .modal-scrim .modal,
  .modal-scrim.dk-leaving,
  .modal-scrim.dk-leaving .modal,
  .modal-scrim-top .modal,
  .modal-scrim-sheet .modal,
  .modal-scrim-sheet.dk-leaving .modal {
    animation: none !important;
  }
}
</style>
