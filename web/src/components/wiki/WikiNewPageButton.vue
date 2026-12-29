<script setup>
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/display/Kbd.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiNewPage } from '@/composables/useWikiNewPage.js';

/**
 * The "New page" button of the Wiki page's header, for a viewer who can write. It is an icon button at 760 px and
 * narrower.
 */

const { canWrite } = useMeta();
const { open } = useWikiNewPage();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Button
    v-if="canWrite"
    :aria-label="isPhone ? 'New page' : undefined"
    :icon="isPhone"
    :title="isPhone ? 'New page (N)' : undefined"
    aria-keyshortcuts="N"
    class="wiki-new-page-button"
    color="primary"
    data-wiki-new-page
    variant="solid"
    @click="open()"
  >
    <IconPlus size="default" />
    <template v-if="!isPhone">
      New page
      <Kbd aria-hidden="true" class="wiki-new-page-button-key" inverse>N</Kbd>
    </template>
  </Button>
</template>

<style scoped>
.wiki-new-page-button {
  height: 32px;
  box-sizing: border-box;
}

.wiki-new-page-button-key {
  margin-left: var(--space-0-5);
}
</style>
