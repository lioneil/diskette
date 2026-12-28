<script setup>
import Flex from '@/components/containers/Flex.vue';
import IconPencil from '@/components/icons/IconPencil.vue';
import Avatar from '@/components/images/Avatar.vue';

// Who made a history entry: the member's avatar, or a pencil mark when the author is unknown. The name is written
// beside it, so a screen reader skips both.
const props = defineProps({
  /** The handle of the author; empty when unknown. */
  handle: { type: String, default: '' },
});
</script>

<template>
  <Avatar v-if="props.handle" :handle="props.handle" aria-hidden="true" size="large" />
  <Flex
    v-else
    align="center"
    aria-hidden="true"
    class="ticket-history-avatar"
    justify="center"
    tag="span"
    title="Unknown author"
  >
    <IconPencil size="default" />
  </Flex>
</template>

<style scoped>
.ticket-history-avatar {
  box-sizing: border-box;
  width: 32px;
  height: 32px;
  border: 1px dashed var(--border-strong);
  border-radius: 50%;
  color: var(--text-dim);
}
</style>
