<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';

/**
 * A titled group in the Settings dialog: a label, a line of explanation and a card holding the controls.
 */
const props = defineProps({
  /** The label over the group. */
  title: { type: String, required: true },
  /** The line of explanation under the label. The `text` slot replaces it when the text needs markup. */
  text: { type: String, default: '' },
});
</script>

<template>
  <Flex tag="section" direction="column" gap="small" data-component="SettingsSection">
    <SectionLabel tag="h3">{{ props.title }}</SectionLabel>
    <p v-if="props.text || $slots.text" class="settings-section-text">
      <slot name="text">{{ props.text }}</slot>
    </p>
    <Sheet border rounded="default">
      <Flex direction="column" gap="default" class="settings-section-row">
        <slot />
      </Flex>
    </Sheet>
  </Flex>
</template>

<style scoped>
.settings-section-text {
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
  line-height: 1.5;
}

.settings-section-row {
  padding: 16px 18px;
}

@media (max-width: 760px) {
  .settings-section-row {
    padding: 14px;
  }
}
</style>
