<script setup>
import { computed, useId, useTemplateRef } from 'vue';
import IconX from '@/components/icons/IconX.vue';
import Button from './Button.vue';
import { useEscapeClose } from '@/composables/useEscapeClose.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';

/**
 * A modal dialog over a backdrop: Escape, a press on the backdrop and the close button all emit close, and Tab stays
 * inside. A title labels it; without one, label does. The head slot replaces the title row. `class` and `style`
 * go to the backdrop; every other attribute, such as `aria-describedby`, goes to the dialog.
 */
const props = defineProps({
  /** The heading of the dialog, which also labels it. */
  title: { type: String, default: '' },
  /** The accessible name when there is no title. */
  label: { type: String, default: '' },
  /** Extra classes for the dialog, such as `flush` or `palette`. */
  contentClass: { type: [String, Array], default: '' },
  /** The widest the dialog grows: a number of pixels, a unitless string of pixels or a CSS length. Unset, it is 480px. */
  maxWidth: { type: [Number, String], default: undefined },
  /** Focus the close button when the dialog opens, for a dialog with nothing else to focus. */
  autofocusClose: { type: Boolean, default: false },
  /** A confirm shows no close button; Escape and its Cancel button still close it. */
  closable: { type: Boolean, default: true },
  /** On a phone the dialog is a sheet that rises from the bottom edge; sheet false keeps it a floating dialog. */
  sheet: { type: Boolean, default: true },
});
/** @type {{(e: 'close'): void}} */
const emit = defineEmits(['close']);
defineOptions({ inheritAttrs: false });
const dialog = useTemplateRef('dialog');
const titleId = useId();
// The width limit goes through a custom property, so the phone sheet's own max-width still wins over it.
const widthStyle = computed(() =>
  props.maxWidth == null
    ? undefined
    : { '--dialog-max-width': /^\d+(\.\d+)?$/.test(String(props.maxWidth)) ? `${props.maxWidth}px` : props.maxWidth },
);

useEscapeClose(() => emit('close'));
useFocusTrap(dialog, () => true);
</script>

<template>
  <div :class="['backdrop', { 'dk-sheet': sheet }, $attrs.class]" :style="$attrs.style" @mousedown.self="emit('close')">
    <div
      v-bind="{ ...$attrs, class: undefined, style: undefined }"
      ref="dialog"
      :class="['dialog', contentClass]"
      :style="widthStyle"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="props.title ? titleId : undefined"
      :aria-label="props.title ? undefined : props.label"
    >
      <div class="dialog-head">
        <slot name="head">
          <h2 :id="titleId" class="dialog-title">{{ title }}</h2>
        </slot>
        <Button v-if="closable" v-autofocus="autofocusClose" icon aria-label="Close" @click="emit('close')">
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
.dialog {
  max-width: var(--dialog-max-width, 480px);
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
