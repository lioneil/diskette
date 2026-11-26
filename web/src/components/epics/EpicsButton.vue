<script setup>
import Button from '@/components/controls/Button.vue';
import IconZap from '@/components/icons/IconZap.vue';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

/**
 * The "Epics" button of the Planning page's header. It opens the sheet that holds the Epics card, and shows only where
 * the card has no room beside the lists, in a main area narrower than 1024 px.
 */
defineProps({
  ...makeDisabledProps(),
  /** Whether the sheet it opens is open. */
  open: { type: Boolean, default: false },
});

/**
 * The button was pressed.
 *
 * @type {(e: 'click') => void}
 */
const emit = defineEmits(['click']);
</script>

<template>
  <Button
    size="small"
    variant="outline"
    class="epics-button"
    data-epics-button
    aria-haspopup="dialog"
    :aria-expanded="open"
    :disabled="disabled"
    @click="emit('click')"
  >
    <IconZap size="default" class="epics-button-mark" />
    Epics
  </Button>
</template>

<style scoped>
.epics-button {
  display: none;
  height: 32px;
  box-sizing: border-box;
}

/* The epic glyph keeps the color the ticket type glyph gives an epic */
.epics-button-mark {
  color: var(--viz-7);
}

@container main (width < 1024px) {
  .epics-button {
    display: inline-flex;
  }
}
</style>
