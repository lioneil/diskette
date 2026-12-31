<script setup>
import Sheet from '@/components/containers/Sheet.vue';
import MarkdownEditorWikiLink from '@/components/document/MarkdownEditorWikiLink.vue';
import MarkdownEditorWikiLinksGroup from '@/components/document/MarkdownEditorWikiLinksGroup.vue';
import { useMarkdownEditorWikiLinks } from '@/composables/useMarkdownEditorWikiLinks.js';

// The list of pages and tickets that opens on [[ in the Markdown editor, at the cursor. The focus stays in the text, so
// a press on the list is kept from moving it.
const { id, isOpen, groups, word, selected, position, select, pick } = useMarkdownEditorWikiLinks();
</script>

<template>
  <Teleport to="body">
    <Sheet
      v-if="isOpen"
      :id="id"
      :style="position"
      aria-label="Pages and tickets"
      border
      border-color="strong"
      class="markdown-editor-wiki-links"
      data-popover="wiki-links"
      elevation="float"
      role="listbox"
      rounded="float"
      @mousedown.prevent
    >
      <MarkdownEditorWikiLinksGroup v-for="group in groups" :key="group.kind" :title="group.title">
        <MarkdownEditorWikiLink
          v-for="{ item, index } in group.items"
          :id="`${id}-o-${index}`"
          :key="item.code"
          :item="item"
          :selected="index === selected"
          :word="word"
          @pick="pick(index)"
          @select="select(index)"
        />
      </MarkdownEditorWikiLinksGroup>
    </Sheet>
  </Teleport>
</template>

<style scoped>
.markdown-editor-wiki-links {
  position: fixed;
  z-index: var(--z-popover);
  box-sizing: border-box;
  width: 360px;
  max-width: calc(100vw - 16px);
  padding: var(--space-1);
  overflow: hidden auto;
  overscroll-behavior: contain;
}
</style>
