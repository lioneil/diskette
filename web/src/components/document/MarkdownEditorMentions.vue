<script setup>
import Sheet from '@/components/containers/Sheet.vue';
import MarkdownEditorMention from '@/components/document/MarkdownEditorMention.vue';
import { useMarkdownEditorMentions } from '@/composables/useMarkdownEditorMentions.js';

// The list of the team that opens on @ in the Markdown editor, at the cursor. The focus stays in the text, so a press
// on the list is kept from moving it.
const { id, isOpen, members, word, selected, position, select, pick } = useMarkdownEditorMentions();
</script>

<template>
  <Teleport to="body">
    <Sheet
      v-if="isOpen"
      :id="id"
      :style="position"
      aria-label="Team members"
      border
      border-color="strong"
      class="markdown-editor-mentions"
      data-popover="mentions"
      elevation="float"
      role="listbox"
      rounded="float"
      @mousedown.prevent
    >
      <MarkdownEditorMention
        v-for="(member, i) in members"
        :id="`${id}-o-${i}`"
        :key="member.handle"
        :member="member"
        :selected="i === selected"
        :word="word"
        @pick="pick(i)"
        @select="select(i)"
      />
    </Sheet>
  </Teleport>
</template>

<style scoped>
.markdown-editor-mentions {
  position: fixed;
  z-index: var(--z-popover);
  box-sizing: border-box;
  width: 280px;
  max-width: calc(100vw - 16px);
  padding: var(--space-1);
  overflow: hidden auto;
  overscroll-behavior: contain;
}
</style>
