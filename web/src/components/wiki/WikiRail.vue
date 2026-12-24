<script setup>
import Block from '@/components/containers/Block.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Divider from '@/components/display/Divider.vue';
import Markdown from '@/components/document/Markdown.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import WikiPageTree from '@/components/wiki/WikiPageTree.vue';
import { useWikiLinks } from '@/composables/useWikiLinks.js';
import { useWikiRail } from '@/composables/useWikiRail.js';

/** The wiki's own sidebar page, where it has one, above the tree of every page. */

/**
 * `pick` is sent when a row of the tree has opened its page, and `escape` when Escape was pressed in the tree.
 *
 * @type {{
 *   (e: 'pick'): void,
 *   (e: 'escape'): void,
 * }}
 */
const emit = defineEmits(['pick', 'escape']);

const { sidebar, isLoading } = useWikiRail();
const { root, paths } = useWikiLinks();
</script>

<template>
  <Sheet aria-label="Wiki pages" border="e" class="wiki-rail" tag="nav">
    <template v-if="sidebar && paths">
      <Block class="wiki-rail-sidebar">
        <Markdown :pages="paths" :root="root" :source="sidebar.content" path="docs/wiki/sidebar.md" size="small" />
      </Block>
      <Divider class="wiki-rail-divider" />
    </template>
    <SkeletonLines v-if="isLoading" :widths="['60%', '80%', '70%', '85%', '55%', '75%', '65%']" aria-busy="true" />
    <WikiPageTree v-else @escape="emit('escape')" @pick="emit('pick')" />
  </Sheet>
</template>

<style scoped>
.wiki-rail {
  flex-shrink: 0;
  width: 240px;
  overflow-y: auto;
  padding: 14px var(--space-2) var(--space-6);
  box-sizing: border-box;
}

.wiki-rail-sidebar {
  padding: 0 var(--space-2) var(--space-3);
}

.wiki-rail-divider {
  margin-bottom: var(--space-2);
}
</style>
