<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import HighlightedText from '@/components/controls/HighlightedText.vue';
import Badge from '@/components/feedback/Badge.vue';
import Avatar from '@/components/images/Avatar.vue';
import { useMarkdownEditorMentions } from '@/composables/useMarkdownEditorMentions.js';
import { useTextMatches } from '@/composables/useTextMatches.js';

// The list of the team that opens on @ in the Markdown editor, at the cursor. The focus stays in the text, so a press
// on the list is kept from moving it.
const { id, isOpen, members, word, selected, position, select, pick } = useMarkdownEditorMentions();
const { parts } = useTextMatches();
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
      <Button
        v-for="(member, i) in members"
        :id="`${id}-o-${i}`"
        :key="member.handle"
        :aria-selected="i === selected"
        class="markdown-editor-mentions-option"
        role="option"
        tabindex="-1"
        unstyled
        @click="pick(i)"
        @mousemove="select(i)"
      >
        <Flex align="center" gap="small" tag="span">
          <Avatar :handle="member.handle" :ring="false" aria-hidden="true" />
          <Flex align="baseline" class="markdown-editor-mentions-words" gap="small" tag="span">
            <HighlightedText :parts="parts(member.name, word)" class="markdown-editor-mentions-name" />
            <HighlightedText
              v-if="member.handle !== member.name"
              :parts="[{ text: '@' }, ...parts(member.handle, word)]"
              class="markdown-editor-mentions-handle"
            />
          </Flex>
          <Badge v-if="member.isAgent" class="markdown-editor-mentions-agent">Agent</Badge>
        </Flex>
      </Button>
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
  max-height: 232px;
  padding: 5px;
  overflow: hidden auto;
  overscroll-behavior: contain;
}
.markdown-editor-mentions-option {
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  line-height: 1.25;
  text-align: left;
  color: var(--text);
  cursor: pointer;
}
.markdown-editor-mentions-option[aria-selected='true'] {
  background: var(--hover);
}
.markdown-editor-mentions-words {
  flex: 1;
  min-width: 0;
}
.markdown-editor-mentions-name {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.markdown-editor-mentions-handle {
  flex: none;
  font-size: 12px;
  color: var(--text-dim);
}
.markdown-editor-mentions-option[aria-selected='true'] .markdown-editor-mentions-agent {
  background: var(--surface);
}
@media (max-width: 760px) {
  .markdown-editor-mentions-option {
    min-height: 44px;
  }
}
</style>
