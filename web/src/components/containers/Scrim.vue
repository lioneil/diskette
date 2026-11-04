<script setup>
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
  <div class="scrim" aria-hidden="true" @click="emit('close')"></div>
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
/* FadeTransition adds dk-leaving while the scrim leaves. The attribute form names that state class, which the scrim does not write. */
:where(.scrim)[class~='dk-leaving'] {
  animation: dk-fade-out var(--dur-fast) var(--ease) forwards;
}
</style>
