<script setup>
import List from '@/components/containers/List.vue';
import WikiPageTreeRow from '@/components/wiki/WikiPageTreeRow.vue';
import { useWikiPageTree } from '@/composables/useWikiPageTree.js';
import { useWikiTree } from '@/composables/useWikiTree.js';
import { useWikiTreeFocus } from '@/composables/useWikiTreeFocus.js';

/** The tree of every page of the wiki, which is one Tab stop with the arrow keys moving inside it. */

/**
 * `pick` is sent when a row has opened its page, and `escape` when Escape was pressed in the tree.
 *
 * @type {{
 *   (e: 'pick'): void,
 *   (e: 'escape'): void,
 * }}
 */
const emit = defineEmits(['pick', 'escape']);

const { childrenOf } = useWikiTree();
const { onClick, onKeydown, onFocusin } = useWikiPageTree(
  () => emit('pick'),
  () => emit('escape'),
);
useWikiTreeFocus();
</script>

<template>
  <List
    ref="tree"
    aria-label="Pages"
    data-component="WikiPageTree"
    gap="xx-small"
    role="tree"
    @click="onClick"
    @focusin="onFocusin"
    @keydown="onKeydown"
  >
    <WikiPageTreeRow v-for="row in childrenOf('')" :key="row.key" :row="row" />
  </List>
</template>
