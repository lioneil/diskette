<script setup>
import Block from '@/components/containers/Block.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import Markdown from '@/components/document/Markdown.vue';
import WikiPageActions from '@/components/wiki/WikiPageActions.vue';
import { useWikiLinks } from '@/composables/useWikiLinks.js';
import { useWikiPageArticle } from '@/composables/useWikiPageArticle.js';

/**
 * The text of a wiki page at the reading size, with when it last changed under its heading. A text with no heading of
 * its own reads under the page's title.
 */
const props = defineProps({
  /** The page, with its text. */
  page: {
    type: /** @type {import('vue').PropType<Awaited<ReturnType<typeof import('@/api/wiki.js').getPage>>>} */ (Object),
    required: true,
  },
});

const { root: ticketsRoot, paths } = useWikiLinks();
const { hasHeading, slot } = useWikiPageArticle();
</script>

<template>
  <Block ref="article" data-component="WikiPageArticle" tag="article">
    <WikiPageActions :path="props.page.path" />
    <Block v-if="!hasHeading" class="wiki-page-article-title" tabindex="-1" tag="h1">{{ props.page.title }}</Block>
    <Teleport :disabled="!slot" :to="slot ?? 'body'">
      <Block class="wiki-page-article-updated">Updated <RelativeTime :iso="props.page.updated" /></Block>
    </Teleport>
    <Markdown
      :pages="paths"
      :path="`docs/wiki/${props.page.path}.md`"
      :root="ticketsRoot"
      :source="props.page.content"
      reading
    />
  </Block>
</template>

<style scoped>
/* The title of a text with no heading reads as the heading would */
.wiki-page-article-title {
  margin: 0 0 var(--space-3);
  font-size: var(--fs-title-lg);
  line-height: 1.2;
  color: var(--heading);
}

.wiki-page-article-updated {
  margin: calc(-1 * var(--space-1)) 0 var(--space-5);
  font-size: var(--fs-sm);
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .wiki-page-article-title {
    font-size: var(--fs-title);
  }
}
</style>
