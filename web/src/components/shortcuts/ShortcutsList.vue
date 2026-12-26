<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Columns from '@/components/containers/Columns.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import ShortcutGroup from '@/components/shortcuts/ShortcutGroup.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useHeldHeight } from '@/composables/useHeldHeight.js';
import { useShortcutsList } from '@/composables/useShortcutsList.js';

/**
 * The content of the Keyboard shortcuts dialog: a search field that stays above the list, and the groups in columns.
 * The dialog mounts it on each opening, so a search never outlasts it.
 */
const { query, term, groups } = useShortcutsList();
const body = useTemplateRef('body');
const { height } = useHeldHeight(useComponentElement(body), () => term.value !== '');
</script>

<template>
  <Block class="shortcuts-list-search">
    <SearchInput
      v-model="query"
      :shortcut="false"
      aria-label="Search shortcuts"
      autofocus
      clearable
      placeholder="Search by name or key"
    />
  </Block>
  <ModalBody ref="body" :style="{ flexBasis: height === null ? undefined : `${height}px` }">
    <Columns v-if="groups.length" :count="3" min-width="300px">
      <ShortcutGroup v-for="group in groups" :key="group.scope" :rows="group.rows" :title="group.title" />
    </Columns>
    <EmptyMessage v-else centered>No shortcut matches “{{ term }}”.</EmptyMessage>
  </ModalBody>
</template>

<style scoped>
.shortcuts-list-search {
  padding: var(--space-3) 18px;
  border-bottom: 1px solid var(--border);
}

@media (max-width: 760px) {
  .shortcuts-list-search {
    padding-inline: var(--space-3);
  }
}
</style>
