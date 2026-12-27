<script setup>
// The categories of the Settings dialog beside the chosen one: vertical tabs under the dialog's title.
import Flex from '@/components/containers/Flex.vue';
import NavRow from '@/components/containers/NavRow.vue';
import Sheet from '@/components/containers/Sheet.vue';
import { useSettingsCategories } from '@/composables/useSettingsCategories.js';

const { categories, chosen, choose, onKeydown } = useSettingsCategories();
</script>

<template>
  <Sheet bg-color="bg" border="e" class="settings-sidebar">
    <h2 class="settings-sidebar-title">Settings</h2>
    <Flex
      aria-label="Settings"
      aria-orientation="vertical"
      class="settings-sidebar-list"
      direction="column"
      gap="xx-small"
      role="tablist"
      @keydown="onKeydown"
    >
      <NavRow
        v-for="category in categories"
        :id="`settings-tab-${category.key}`"
        :key="category.key"
        v-autofocus="category.key === chosen"
        :active="category.key === chosen"
        :aria-selected="category.key === chosen"
        :tabindex="category.key === chosen ? undefined : -1"
        aria-controls="settings-panel"
        class="settings-sidebar-row"
        role="tab"
        link
        @click="choose(category.key)"
      >
        <template #icon><component :is="category.icon" class="settings-sidebar-icon" size="default" /></template>
        {{ category.title }}
      </NavRow>
    </Flex>
  </Sheet>
</template>

<style scoped>
.settings-sidebar {
  flex: none;
  width: 200px;
  overflow-y: auto;
}

.settings-sidebar-title {
  margin: 0;
  padding: 18px var(--space-5) var(--space-1-5);
  font-size: var(--fs-title-sm);
}

.settings-sidebar-list {
  padding: var(--space-3) 10px;
}

.settings-sidebar .settings-sidebar-row {
  padding: var(--space-2) 10px;
}

.settings-sidebar .settings-sidebar-row:focus-visible {
  outline-offset: -2px;
}

/* With the row's own gap, the icon is 10px from the label. */
.settings-sidebar-icon {
  margin-right: var(--space-0-5);
}
</style>
