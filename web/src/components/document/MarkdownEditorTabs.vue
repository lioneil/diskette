<script setup>
import { useTemplateRef } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import IconBookOpenText from '@/components/icons/IconBookOpenText.vue';
import IconCodeXml from '@/components/icons/IconCodeXml.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useMarkdownEditorTabs } from '@/composables/useMarkdownEditorTabs.js';

// The Markdown editor's Visual and Markdown tabs.
defineProps({
  /** The start of the ids that tie each tab to its panel: `{idPrefix}-tab-{name}` controls `{idPrefix}-{name}`. */
  idPrefix: { type: String, required: true },
});

const PANES = [
  { name: 'visual', label: 'Visual', icon: IconBookOpenText },
  { name: 'markdown', label: 'Markdown', icon: IconCodeXml },
];

const tablist = useComponentElement(useTemplateRef('tablist'));
const { tab, setTab, onKeydown } = useMarkdownEditorTabs(tablist);
</script>

<template>
  <Sheet
    ref="tablist"
    bg-color="surface-2"
    border
    class="markdown-editor-tabs"
    role="tablist"
    rounded="control"
    @keydown.capture="onKeydown"
  >
    <Flex gap="x-small">
      <Button
        v-for="p in PANES"
        :id="`${idPrefix}-tab-${p.name}`"
        :key="p.name"
        :aria-controls="`${idPrefix}-${p.name}`"
        :aria-label="p.label"
        :aria-selected="tab === p.name"
        :data-tab="p.name"
        :tabindex="tab === p.name ? 0 : -1"
        :title="p.label"
        class="markdown-editor-tabs-tab"
        role="tab"
        unstyled
        @click="setTab(p.name)"
      >
        <component :is="p.icon" />
      </Button>
    </Flex>
  </Sheet>
</template>

<style scoped>
.markdown-editor-tabs {
  flex: none;
  margin-left: auto;
  padding: 2px;
}
.markdown-editor-tabs-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-dim);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: pointer;
}
.markdown-editor-tabs-tab:hover {
  color: var(--text);
}
.markdown-editor-tabs-tab[aria-selected='true'] {
  background: var(--bg);
  color: var(--text);
  box-shadow: 0 0 0 1px var(--border-strong);
}
.markdown-editor-tabs-tab:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: 1px;
}
</style>
