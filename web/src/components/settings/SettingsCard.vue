<script setup>
import { useId } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

/**
 * One card of a Settings section: a bordered sheet with an optional title over its controls. The default slot
 * receives `{ titleId }`, the title's id (`undefined` with no title), for a control the title names.
 */
const props = defineProps({
  /** The title at the top of the card. */
  title: { type: String, default: '' },
});

const titleId = useId();
</script>

<template>
  <Sheet border rounded="default" data-component="SettingsCard">
    <Flex direction="column" gap="default" class="settings-card-body">
      <strong v-if="props.title" :id="titleId" class="settings-card-title">{{ props.title }}</strong>
      <slot :title-id="props.title ? titleId : undefined" />
    </Flex>
  </Sheet>
</template>

<style scoped>
.settings-card-body {
  padding: 16px 18px;
}

.settings-card-title {
  font-size: var(--fs-ui);
  font-weight: 600;
}

@media (max-width: 760px) {
  .settings-card-body {
    padding: 14px;
  }
}
</style>
