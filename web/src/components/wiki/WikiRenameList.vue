<script setup>
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';

/** One list of what a rename left to look at, under its heading. The slot takes the items. */
const props = defineProps({
  /** The heading over the list. */
  title: { type: String, required: true },
});
</script>

<template>
  <Flex direction="column" gap="x-small" tag="section">
    <SectionLabel tag="h3">{{ props.title }}</SectionLabel>
    <List gap="x-small">
      <slot />
    </List>
  </Flex>
</template>
