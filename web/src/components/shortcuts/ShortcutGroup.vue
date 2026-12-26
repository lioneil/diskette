<script setup>
import { useId } from 'vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';
import Flex from '@/components/containers/Flex.vue';
import HighlightedText from '@/components/controls/HighlightedText.vue';
import KeyCombo from '@/components/display/KeyCombo.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';

/** One titled group of the Keyboard shortcuts list, with the text and the keys a search matched marked. */
defineProps({
  /** The group's heading. */
  title: { type: String, required: true },
  /** The shortcuts, each with its label split around the matches, its keys and the keys that match. */
  rows: {
    type: /** @type {import('vue').PropType<Array<{ label: string, parts: Array<{ text: string, mark?: boolean }>, keys: string[], marked: string[] }>>} */ (
      Array
    ),
    default: () => [],
  },
});
const titleId = useId();
</script>

<template>
  <Flex :aria-labelledby="titleId" direction="column" gap="default" tag="section">
    <SectionLabel :id="titleId" tag="h3">{{ title }}</SectionLabel>
    <DescriptionList column-gap="x-large" columns="1fr auto" gap="default">
      <template v-for="row in rows" :key="row.label">
        <DescriptionTerm><HighlightedText :parts="row.parts" color="primary" /></DescriptionTerm>
        <DescriptionDetails align="end">
          <KeyCombo :keys="row.keys" :marked="row.marked" />
        </DescriptionDetails>
      </template>
    </DescriptionList>
  </Flex>
</template>
