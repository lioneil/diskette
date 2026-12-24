<script setup>
import Block from '@/components/containers/Block.vue';
import Markdown from '@/components/document/Markdown.vue';
import { useWikiLinks } from '@/composables/useWikiLinks.js';
import { useWikiPage } from '@/composables/useWikiPage.js';

/** The page the address opens, at the reading size, in its own scrolling column. */

const { page, focusHeading } = useWikiPage();
const { root: ticketsRoot, paths } = useWikiLinks();

defineExpose({ focusHeading });
</script>

<template>
  <Block ref="root" class="wiki-page" data-component="WikiPage">
    <Block class="wiki-page-column">
      <Markdown
        v-if="page && paths"
        :pages="paths"
        :path="`docs/wiki/${page.path}.md`"
        :root="ticketsRoot"
        :source="page.content"
        reading
      />
    </Block>
  </Block>
</template>

<style scoped>
.wiki-page {
  flex: 1;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
}

.wiki-page-column {
  max-width: 804px;
  margin: 0 auto;
  padding: 30px 40px 56px;
  box-sizing: border-box;
}

@media (max-width: 760px) {
  .wiki-page-column {
    padding: 18px 18px 40px;
  }
}
</style>
