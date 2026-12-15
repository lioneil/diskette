<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';

/** The viewer's handle and name, drawn above the user menu's rows. With no handle it reads that no identity is set. */
defineProps({
  /** The viewer's handle; empty when no identity is set. */
  handle: { type: String, default: '' },
  /** The viewer's name, drawn under the handle. */
  name: { type: String, default: '' },
  /** Whether the menu is the phone's bottom sheet, which draws the text larger. */
  phone: { type: Boolean, default: false },
});
</script>

<template>
  <Flex direction="column" gap="none" :class="['user-menu-identity', { 'user-menu-identity-phone': phone }]">
    <Block v-if="!handle" tag="span" class="user-menu-identity-empty">No identity set</Block>
    <template v-else>
      <Block tag="span" class="user-menu-identity-handle">{{ handle }}</Block>
      <Block v-if="name" tag="span" class="user-menu-identity-name">{{ name }}</Block>
    </template>
  </Flex>
</template>

<style scoped>
.user-menu-identity {
  padding: 6px 10px 8px;
  font-size: 13px;
  line-height: 1.25;
  cursor: default;
}

.user-menu-identity-handle {
  font-weight: 700;
  color: var(--text);
}

.user-menu-identity-name {
  overflow: hidden;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-menu-identity-empty {
  font-weight: 700;
  color: var(--text-dim);
}

.user-menu-identity-phone {
  font-size: var(--fs-base);
}

.user-menu-identity-phone .user-menu-identity-name {
  font-size: var(--fs-sm);
}
</style>
