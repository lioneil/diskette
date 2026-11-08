<script setup>
const props = defineProps({
  /** Draws no dimming: a transparent layer that only catches clicks outside the surface it sits behind. */
  clear: { type: Boolean, default: false },
});

/**
 * Events the scrim sends to the parent.
 *
 * - `close` is sent when the scrim is clicked.
 *
 * @type {{(e: 'close'): void}}
 */
const emit = defineEmits(['close']);
</script>

<template>
  <div :class="['scrim', { 'scrim-clear': props.clear }]" aria-hidden="true" @click="emit('close')"></div>
</template>

<style scoped>
/* A dimmed layer over the whole window, behind a phone's sheet. A parent restacks it through its own class, which outranks this zero-specificity rule. */
:where(.scrim) {
  position: fixed;
  inset: 0;
  z-index: calc(var(--z-sheet) - 1);
  background: var(--scrim);
  animation: fade var(--dur) var(--ease);
}
/* FadeTransition adds fade-transition-leaving while the scrim leaves. */
:where(.scrim).fade-transition-leaving {
  animation: fade-out var(--dur-fast) var(--ease) forwards;
}
/* A clear scrim covers the page beside a drawer on a desktop, and the whole window below a phone's sheet. */
:where(.scrim-clear) {
  position: absolute;
  z-index: 2;
  background: none;
  animation: none;
}
@media (max-width: 760px) {
  :where(.scrim-clear) {
    position: fixed;
    z-index: calc(var(--z-sheet) - 1);
  }
}
</style>
