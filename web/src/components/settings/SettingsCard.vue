<script setup>
import { useId } from 'vue';
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
import CardHeader from '@/components/containers/CardHeader.vue';
import Flex from '@/components/containers/Flex.vue';

/**
 * One card of a Settings section: a `Card` with an optional `CardHeader` for the title over its controls. The default slot
 * receives `{ titleId }`, the title's id (`undefined` with no title), for a control the title names.
 */
const props = defineProps({
  /** The title at the top of the card. */
  title: { type: String, default: '' },
});

const titleId = useId();
</script>

<template>
  <Card data-component="SettingsCard">
    <CardHeader v-if="props.title" :id="titleId" :title="props.title" />
    <CardBody>
      <Flex direction="column" gap="default">
        <slot :title-id="props.title ? titleId : undefined" />
      </Flex>
    </CardBody>
  </Card>
</template>
