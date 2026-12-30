<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import ListItem from '@/components/containers/ListItem.vue';
import WikiRenameList from '@/components/wiki/WikiRenameList.vue';
import { useWikiRename } from '@/composables/useWikiRename.js';

/**
 * What a rename did and what it left to look at: the files that could not be updated, each with the reason, and the
 * links that now open another page.
 */

const { result, summary } = useWikiRename();
</script>

<template>
  <Flex class="wiki-rename-result" direction="column" gap="large">
    <Block>{{ summary }}</Block>
    <WikiRenameList v-if="result.failed.length" title="Could not be updated">
      <ListItem v-for="file in result.failed" :key="file.path">
        {{ file.path }}
        <Block class="wiki-rename-result-reason">{{ file.error }}</Block>
      </ListItem>
    </WikiRenameList>
    <WikiRenameList v-if="result.retargeted.length" title="Now open another page">
      <ListItem v-for="(link, at) in result.retargeted" :key="at">
        {{ link.link }} in {{ link.path }} opens {{ link.opens }}
      </ListItem>
    </WikiRenameList>
  </Flex>
</template>

<style scoped>
/* A long path has no space to break at */
.wiki-rename-result {
  overflow-wrap: anywhere;
}

.wiki-rename-result-reason {
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
</style>
