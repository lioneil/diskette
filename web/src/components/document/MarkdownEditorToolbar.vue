<script setup>
import { useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SlideGroup from '@/components/containers/SlideGroup.vue';
import Button from '@/components/controls/Button.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useMarkdownEditorToolbar } from '@/composables/useMarkdownEditorToolbar.js';

// The Markdown editor's toolbar of formatting tools, with a slot after them. A press on it keeps the focus in the text.
const toolbar = useComponentElement(useTemplateRef('toolbar'));
const { tools, stop, isLinkOpen, onKeydown, showTool, run, isActive, canRun } = useMarkdownEditorToolbar(toolbar);
</script>

<template>
  <Sheet
    ref="toolbar"
    aria-label="Formatting"
    border="b"
    class="markdown-editor-toolbar"
    role="toolbar"
    @keydown.capture="onKeydown"
    @mousedown.prevent
  >
    <Flex align="center" gap="default">
      <SlideGroup @focusin="showTool">
        <Flex align="center" gap="default">
          <Flex v-for="(group, i) in tools" :key="i" gap="x-small">
            <Button
              v-for="t in group"
              :key="t.name"
              :active="isActive(t.name)"
              :aria-disabled="canRun(t.name) ? undefined : 'true'"
              :aria-expanded="t.name === 'link' ? isLinkOpen : undefined"
              :aria-label="t.label"
              :data-tool="t.name"
              :tabindex="t.name === stop ? 0 : -1"
              :title="t.label"
              class="markdown-editor-toolbar-tool"
              icon
              size="x-small"
              @click="run(t.name)"
            >
              <component :is="t.icon" size="large" />
            </Button>
          </Flex>
        </Flex>
      </SlideGroup>
      <slot />
    </Flex>
  </Sheet>
</template>

<style scoped>
.markdown-editor-toolbar {
  padding: 4px 6px;
  border-radius: calc(var(--radius-control) - 1px) calc(var(--radius-control) - 1px) 0 0;
  animation: markdown-editor-toolbar-enter 140ms var(--ease-out);
}
@keyframes markdown-editor-toolbar-enter {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
/* The toolbar's class, written twice, lifts these above Button's own rules for the same properties. The corner and the instant
   hover keep the tools as they were. A disabled tool carries aria-disabled in place of the disabled attribute, which
   would swallow the mouse events that keep focus in the text, and stays inert because the toolbar's mousedown handler
   keeps focus and run ignores it. */
.markdown-editor-toolbar.markdown-editor-toolbar .markdown-editor-toolbar-tool {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-control);
  transition-duration: var(--dur-instant);
  /* The width of SlideGroup's edge fade and the focus ring, so a focused tool scrolls clear of the fade */
  scroll-margin-inline: 36px;
}
@media (prefers-reduced-motion: reduce) {
  .markdown-editor-toolbar {
    animation: none;
  }
}
</style>
