<script setup>
import Block from '@/components/containers/Block.vue';
import MarkdownWindow from '@/components/document/MarkdownWindow.vue';

// The empty line of a description that may be written: a click, Enter or Space on it asks to open the editor.
/**
 * - `open`: the line was activated.
 *
 * @type {{(e: 'open'): void}}
 */
const emit = defineEmits(['open']);
</script>

<template>
  <Block
    class="body-editor-empty"
    role="button"
    tabindex="0"
    @click="emit('open')"
    @keydown.enter.self.prevent="emit('open')"
    @keydown.space.self.prevent="emit('open')"
  >
    <MarkdownWindow>No description yet. Click to add one.</MarkdownWindow>
  </Block>
</template>

<style scoped>
.body-editor-empty {
  cursor: text;
  transition: background var(--dur-instant) var(--ease);
}
.body-editor-empty:hover {
  background: var(--hover);
}
.body-editor-empty:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
</style>
