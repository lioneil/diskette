<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IllustrationNotFound from '@/components/illustrations/IllustrationNotFound.vue';
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
import IllustrationWiki from '@/components/illustrations/IllustrationWiki.vue';

/** What the wiki shows in place of a page: that it is loading, that it failed to load, or why there is none. */
const props = defineProps({
  /** Why there is no page on screen. */
  view: {
    type: /** @type {import('vue').PropType<'loading' | 'no-home' | 'no-pages' | 'missing' | 'deleted' | 'error'>} */ (
      String
    ),
    required: true,
  },
  /** Whether Retry is working. */
  isWorking: { type: Boolean, default: false },
});

/**
 * `retry` is sent when Retry is pressed, and `home` when the button back to the wiki home is.
 *
 * @type {{
 *   (e: 'retry'): void,
 *   (e: 'home'): void,
 * }}
 */
const emit = defineEmits(['retry', 'home']);
</script>

<template>
  <Flex
    v-if="props.view === 'loading'"
    aria-busy="true"
    class="wiki-page-message-loading"
    direction="column"
    gap="x-large"
  >
    <SkeletonLines :widths="['', '92%', '70%']" title />
    <SkeletonLines :widths="['40%', '', '96%', '88%', '60%']" />
    <SkeletonLines :widths="['', '94%', '72%']" />
  </Flex>

  <EmptyState v-else-if="props.view === 'error'" role="alert" title="Cannot load the page.">
    <template #art>
      <IllustrationServerError class="wiki-page-message-art wiki-page-message-art-error" />
    </template>
    <template #actions>
      <Button :aria-busy="props.isWorking" :disabled="props.isWorking" variant="solid" @click="emit('retry')">
        Retry
      </Button>
    </template>
  </EmptyState>

  <EmptyState v-else-if="props.view === 'no-home'" text="Add docs/wiki/home.md to set one." title="No home page yet">
    <template #art>
      <IllustrationWiki class="wiki-page-message-art" />
    </template>
  </EmptyState>

  <EmptyState v-else-if="props.view === 'no-pages'" text="Add Markdown files to docs/wiki." title="No wiki pages yet">
    <template #art>
      <IllustrationWiki class="wiki-page-message-art" />
    </template>
  </EmptyState>

  <EmptyState v-else :title="props.view === 'deleted' ? 'This page was deleted' : 'Page not found'">
    <template #art>
      <IllustrationNotFound class="wiki-page-message-art" />
    </template>
    <template #actions>
      <Button size="small" variant="solid" @click="emit('home')">Back to the wiki home</Button>
    </template>
  </EmptyState>
</template>

<style scoped>
.wiki-page-message-loading {
  max-width: 804px;
  margin: 0 auto;
  padding: 30px var(--space-10);
}

.wiki-page-message-art {
  width: 96px;
  height: 96px;
  margin-bottom: var(--space-1);
  color: var(--border-strong);
  --illustration-ink: var(--text-dim);
  --illustration-tint: var(--accent);
}

.wiki-page-message-art-error {
  --illustration-tint: var(--error);
}

@media (max-width: 760px) {
  .wiki-page-message-loading {
    padding: 18px;
  }
}
</style>
