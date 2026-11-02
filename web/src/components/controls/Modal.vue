<script setup>
import { useId, useTemplateRef } from 'vue';
import IconX from '@/components/icons/IconX.vue';
import Button from './Button.vue';
import { useEscapeClose } from '@/composables/useEscapeClose.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';

// A modal dialog over a backdrop: Escape, a press on the backdrop and the close button all emit close,
// and Tab stays inside. A title labels it; without one, label does. The head slot replaces the title row.
const props = defineProps({
  title: { type: String, default: '' },
  label: { type: String, default: '' },
  // The id of the element that describes the dialog, such as a confirm's message.
  describedby: { type: String, default: '' },
  // Extra classes for the backdrop (dk-settings) and the dialog (flush, palette).
  backdropClass: { type: [String, Array], default: '' },
  dialogClass: { type: [String, Array], default: '' },
  // Focus the close button when the dialog opens, for a dialog with nothing else to focus.
  autofocusClose: { type: Boolean, default: false },
  // A confirm shows no close button; Escape and its Cancel button still close it.
  closable: { type: Boolean, default: true },
  // On a phone the dialog is a sheet that rises from the bottom edge; sheet false keeps it a floating dialog.
  sheet: { type: Boolean, default: true },
  // A narrow dialog is at most 440px wide, for a short form.
  narrow: { type: Boolean, default: false },
});
const emit = defineEmits(['close']);
const dialog = useTemplateRef('dialog');
const titleId = useId();

useEscapeClose(() => emit('close'));
useFocusTrap(dialog, () => true);
</script>

<template>
  <div :class="['backdrop', { 'dk-sheet': sheet }, backdropClass]" @mousedown.self="emit('close')">
    <div
      ref="dialog"
      :class="['dialog', { 'dk-narrow': narrow }, dialogClass]"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="props.title ? titleId : undefined"
      :aria-label="props.title ? undefined : props.label"
      :aria-describedby="describedby || undefined"
    >
      <div class="dialog-head">
        <slot name="head">
          <h2 :id="titleId" class="dialog-title">{{ title }}</h2>
        </slot>
        <Button v-if="closable" v-autofocus="autofocusClose" icon-only aria-label="Close" @click="emit('close')">
          <IconX />
        </Button>
      </div>
      <slot />
      <div v-if="$slots.foot" class="dialog-foot"><slot name="foot" /></div>
    </div>
  </div>
</template>

<style scoped>
/* Enter and leave. Vue keeps a leaving element in the page until its animation ends. */
.backdrop.dk-leaving {
  animation: dk-fade-out 130ms var(--ease) forwards;
}
.backdrop.dk-leaving .dialog {
  animation: dk-sink 130ms var(--ease) forwards;
}
.dialog.dk-narrow {
  max-width: 440px;
  max-height: calc(100dvh - 40px);
}

/* The phone bottom sheet: the dialog fills the width and sits on the bottom edge, clear of the home indicator */
@media (max-width: 760px) {
  .backdrop.dk-sheet {
    align-items: flex-end;
    padding: 0;
  }
  .dk-sheet .dialog {
    max-width: none;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
  }
}
</style>
