<script setup>
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
import Flex from '@/components/containers/Flex.vue';

/**
 * One card of a Settings section: a `Card` with its optional title over its controls. The default slot receives
 * `{ titleId }`, the title's id (`undefined` with no title), for a control the title names.
 */
const props = defineProps({
  /** The title at the top of the card. */
  title: { type: String, default: '' },
});
</script>

<template>
  <Card :title="props.title" data-component="SettingsCard">
    <template #default="{ titleId }">
      <CardBody>
        <Flex direction="column" gap="default">
          <slot :title-id="titleId" />
        </Flex>
      </CardBody>
    </template>
  </Card>
</template>
