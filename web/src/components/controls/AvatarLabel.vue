<script setup>
import Flex from '@/components/containers/Flex.vue';
import Avatar from '@/components/controls/Avatar.vue';

/** An avatar beside the member's handle and, when given, the member's name. */
const props = defineProps({
  /** The member's handle; empty draws the unassigned face and `emptyLabel`. */
  handle: { type: String, default: '' },
  /** The member's full name, drawn under the handle. */
  name: { type: String, default: '' },
  /** `small` (16px), `default` (24px) or `large` (32px). */
  size: { type: /** @type {import('vue').PropType<'small' | 'default' | 'large'>} */ (String), default: 'default' },
  /** The text drawn when `handle` is empty. */
  emptyLabel: { type: String, default: 'Unassigned' },
});
</script>

<template>
  <Flex align="center" :gap="props.size === 'small' ? 'small' : 'default'">
    <Avatar :handle="props.handle" :size="props.size" />
    <Flex direction="column" gap="none" class="avatar-label-text">
      <strong v-if="props.handle" :class="{ 'avatar-label-handle-large': props.size === 'large' }">
        {{ props.handle }}
      </strong>
      <strong v-else class="avatar-label-empty">{{ props.emptyLabel }}</strong>
      <small v-if="props.name" class="avatar-label-name">{{ props.name }}</small>
    </Flex>
  </Flex>
</template>

<style scoped>
.avatar-label-text {
  min-width: 0;
}

.avatar-label-handle-large {
  font-size: var(--fs-md);
  font-weight: 600;
}

.avatar-label-empty {
  color: var(--text-dim);
}

.avatar-label-name {
  overflow: hidden;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
