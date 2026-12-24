<script setup>
/**
 * A lane's menu and the button that opens it. A collapsed lane draws no button, and its menu still opens through
 * `show`.
 */
import { useTemplateRef } from 'vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import OverflowButton from '@/components/controls/OverflowButton.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useDropMenuHandle } from '@/composables/useDropMenuHandle.js';
import { useLaneMenu } from '@/composables/useLaneMenu.js';

const props = defineProps({
  /** The lane's column name. */
  name: { type: String, required: true },
  /** The lane's shown title. */
  title: { type: String, required: true },
});

const { items, pick, isCollapsed } = useLaneMenu(
  () => props.name,
  () => props.title,
);
const menu = useTemplateRef('menu');
const more = useTemplateRef('more');
defineExpose({ ...useDropMenuHandle(menu), button: useComponentElement(more) });
</script>

<template>
  <DropMenu
    ref="menu"
    :aria-label="`Lane actions for ${title}`"
    :items="items"
    :keep-open="false"
    role="menuitem"
    @pick="pick"
  >
    <template #trigger="{ open, toggle }">
      <OverflowButton
        v-if="!isCollapsed"
        ref="more"
        :aria-label="`Lane actions for ${title}`"
        :expanded="open"
        data-lane-actions
        size="x-small"
        title="Lane actions"
        @click="toggle"
      />
    </template>
  </DropMenu>
</template>
