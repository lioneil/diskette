<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import IconPencil from '@/components/icons/IconPencil.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useWikiPageActions } from '@/composables/useWikiPageActions.js';

/** The pencil and the three dots at the top right of a wiki page's text, for a viewer who can write. */
const props = defineProps({
  /** The path of the open page. */
  path: { type: String, required: true },
});

const { canWrite } = useMeta();
const { items, editPage, pick } = useWikiPageActions(() => props.path);
</script>

<template>
  <Flex v-if="canWrite" align="center" class="wiki-page-actions" gap="x-small">
    <Button
      aria-keyshortcuts="E"
      aria-label="Edit the page"
      icon
      size="small"
      title="Edit the page (E)"
      @click="editPage"
    >
      <IconPencil size="small" />
    </Button>
    <DropMenu :items="items" :keep-open="false" aria-label="More actions" role="menuitem" @pick="pick">
      <template #trigger="{ open: expanded, toggle }">
        <OverflowButton :expanded="expanded" aria-label="More actions" title="More actions" @click="toggle" />
      </template>
    </DropMenu>
  </Flex>
</template>

<style scoped>
/* Floated, so a long heading wraps beside the buttons */
.wiki-page-actions {
  float: right;
  margin: 2px -8px var(--space-2) var(--space-2);
}
</style>
