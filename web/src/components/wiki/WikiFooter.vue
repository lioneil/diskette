<script setup>
import Block from '@/components/containers/Block.vue';
import Markdown from '@/components/document/Markdown.vue';
import { useWikiFooter } from '@/composables/useWikiFooter.js';
import { useWikiLinks } from '@/composables/useWikiLinks.js';

/** The wiki's own footer page, where it has one. */

const { footer } = useWikiFooter();
const { root, paths } = useWikiLinks();
</script>

<template>
  <Block v-if="footer && paths" class="wiki-footer" data-component="WikiFooter" tag="footer">
    <Markdown
      :pages="paths"
      :root="root"
      :source="footer.content"
      class="wiki-footer-text"
      path="docs/wiki/footer.md"
    />
  </Block>
</template>

<style scoped>
.wiki-footer {
  margin-top: 36px;
  padding-top: 14px;
  border-top: 1px solid var(--border-strong);
}

.wiki-footer .wiki-footer-text {
  color: var(--text-dim);
}
</style>
