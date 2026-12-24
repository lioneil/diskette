<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import { useWikiPageTreeRow } from '@/composables/useWikiPageTreeRow.js';

/** One row of the page tree, a page or a folder, with the rows of an expanded folder under it. */
const props = defineProps({
  /** The row, as the tree lists it. */
  row: {
    type: /** @type {import('vue').PropType<ReturnType<ReturnType<typeof import('@/composables/useWikiTree.js').useWikiTree>['childrenOf']>[number]>} */ (
      Object
    ),
    required: true,
  },
});

const { isCurrent, isTabStop, isMenuOpen, children, onContextmenu, onKeydown } = useWikiPageTreeRow(props);
</script>

<template>
  <ListItem role="none">
    <Flex
      ref="row"
      :aria-current="isCurrent ? 'page' : undefined"
      :aria-expanded="props.row.isFolder ? props.row.isExpanded : undefined"
      :aria-level="props.row.level"
      :aria-posinset="props.row.posinset"
      :aria-setsize="props.row.setsize"
      :class="['wiki-page-tree-row', { 'wiki-page-tree-row-open': isMenuOpen }]"
      :data-key="props.row.key"
      :style="{ '--wiki-page-tree-row-level': props.row.level }"
      :tabindex="isTabStop ? 0 : -1"
      :title="props.row.name"
      align="center"
      gap="x-small"
      role="treeitem"
      @contextmenu="onContextmenu"
      @keydown="onKeydown"
    >
      <!-- A pointer target only: the keys expand a folder from its row, which says whether it is expanded. -->
      <Flex
        :data-chevron="props.row.isFolder ? '' : undefined"
        align="center"
        aria-hidden="true"
        class="wiki-page-tree-row-chevron"
        justify="center"
        tag="span"
      >
        <IconChevronRight v-if="props.row.isFolder" size="small" />
      </Flex>
      <Block class="wiki-page-tree-row-label" tag="span">{{ props.row.name }}</Block>
    </Flex>
    <List v-if="children.length" class="wiki-page-tree-row-group" gap="xx-small" role="group">
      <WikiPageTreeRow v-for="child in children" :key="child.key" :row="child" />
    </List>
  </ListItem>
</template>

<style scoped>
.wiki-page-tree-row {
  min-width: 0;
  padding: 5px var(--space-2);
  /* Each level under the first steps in by the same amount */
  padding-left: calc(var(--space-2) + (var(--wiki-page-tree-row-level) - 1) * var(--space-4));
  border-radius: var(--radius-sm);
  color: var(--text-dim);
  font-size: var(--fs-md);
  line-height: 1.35;
  cursor: pointer;
  user-select: none;
}

.wiki-page-tree-row:hover,
.wiki-page-tree-row-open {
  background: var(--hover);
  color: var(--text);
}

.wiki-page-tree-row[aria-current='page'] {
  background: var(--accent-soft);
  color: var(--accent);
}

.wiki-page-tree-row-chevron {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border-radius: var(--radius-xs);
}

.wiki-page-tree-row-chevron[data-chevron]:hover {
  background: var(--border);
}

.wiki-page-tree-row-chevron svg {
  transition: transform var(--dur) var(--ease);
}

.wiki-page-tree-row[aria-expanded='true'] .wiki-page-tree-row-chevron svg {
  transform: rotate(90deg);
}

.wiki-page-tree-row-label {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.wiki-page-tree-row-group {
  margin-top: var(--space-0-5);
}
</style>
