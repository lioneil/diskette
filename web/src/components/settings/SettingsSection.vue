<script setup>
import Flex from '@/components/containers/Flex.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';

/**
 * A titled group in the Settings dialog: a label, a line of explanation and the cards with the controls.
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
    <slot />
  </Flex>
</template>

<style scoped>
.settings-section-text {
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
  line-height: 1.5;
}
</style>
