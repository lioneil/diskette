<script setup>
// The categories of the Settings dialog. Beside the chosen category they are vertical tabs under the dialog's title,
// and on a phone they are a list of buttons that each open one.
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import NavRow from '@/components/containers/NavRow.vue';
import { useSettingsCategories } from '@/composables/useSettingsCategories.js';

const { categories, chosen, isPhone, choose, onKeydown } = useSettingsCategories();
</script>

<template>
  <Sheet :bg-color="isPhone ? 'surface' : 'bg'" :border="isPhone ? false : 'e'" class="settings-sidebar">
    <h2 v-if="!isPhone" class="settings-sidebar-title">Settings</h2>
    <Flex
      :aria-label="isPhone ? undefined : 'Settings'"
      :aria-orientation="isPhone ? undefined : 'vertical'"
      :role="isPhone ? undefined : 'tablist'"
      class="settings-sidebar-list"
      direction="column"
      gap="xx-small"
      @keydown="onKeydown"
    >
      <NavRow
        v-for="category in categories"
        :id="`settings-tab-${category.key}`"
        :key="category.key"
        v-autofocus="category.key === chosen"
        :active="!isPhone && category.key === chosen"
        :aria-controls="isPhone ? undefined : 'settings-panel'"
        :aria-selected="isPhone ? undefined : category.key === chosen"
        :role="isPhone ? undefined : 'tab'"
        :tabindex="isPhone || category.key === chosen ? undefined : -1"
        class="settings-sidebar-row"
        link
        @click="choose(category.key)"
      >
        <template #icon><component :is="category.icon" class="settings-sidebar-icon" size="default" /></template>
        {{ category.title }}
        <template v-if="isPhone" #append><IconChevronRight class="settings-sidebar-chevron" size="default" /></template>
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

.settings-sidebar-chevron {
  margin-left: auto;
}

@media (max-width: 760px) {
  .settings-sidebar {
    width: 100%;
  }

  .settings-sidebar-list {
    padding: 10px;
  }

  .settings-sidebar .settings-sidebar-row {
    min-height: 44px;
    color: var(--text);
    font-size: 16px;
  }
}
</style>
