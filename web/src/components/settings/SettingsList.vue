<script setup>
// The categories of the Settings dialog on a phone: a list of buttons that each open one.
import Flex from '@/components/containers/Flex.vue';
import NavRow from '@/components/containers/NavRow.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import { useSettingsCategories } from '@/composables/useSettingsCategories.js';

const { categories, chosen, choose } = useSettingsCategories();
</script>

<template>
  <Flex class="settings-list" direction="column" gap="xx-small">
    <NavRow
      v-for="category in categories"
      :id="`settings-tab-${category.key}`"
      :key="category.key"
      v-autofocus="category.key === chosen"
      class="settings-list-row"
      link
      @click="choose(category.key)"
    >
      <template #icon><component :is="category.icon" class="settings-list-icon" size="default" /></template>
      {{ category.title }}
      <template #append>
        <StatusDot v-if="category.unread" bg-color="var(--accent)" class="settings-list-dot" />
        <IconChevronRight class="settings-list-chevron" size="default" />
      </template>
    </NavRow>
  </Flex>
</template>

<style scoped>
.settings-list {
  width: 100%;
  padding: 10px;
  overflow-y: auto;
}

.settings-list .settings-list-row {
  min-height: 44px;
  padding: var(--space-2) 10px;
  color: var(--text);
  font-size: 16px;
}

.settings-list .settings-list-row:focus-visible {
  outline-offset: -2px;
}

/* With the row's own gap, the icon is 10px from the label. */
.settings-list-icon {
  margin-right: var(--space-0-5);
}

.settings-list-chevron,
.settings-list-dot {
  margin-left: auto;
}

/* The dot takes the free space, so the chevron follows it at the row's gap. */
.settings-list-dot + .settings-list-chevron {
  margin-left: 0;
}
</style>
