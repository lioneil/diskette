<script setup>
import { computed } from 'vue';
import IconBotMessageSquare from '@/components/icons/IconBotMessageSquare.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useAvatar } from '@/composables/useAvatar.js';

// A team member's avatar. nobody shows the placeholder for an unassigned ticket or an unset identity.
const props = defineProps({
  handle: { type: String, default: '' },
  nobody: { type: Boolean, default: false },
  /** `small` (16px), `default` (24px) or `large` (32px). */
  size: { type: /** @type {import('vue').PropType<'small' | 'default' | 'large'>} */ (String), default: 'default' },
});

const { name, agent, initials } = useAvatar(() => props.handle);
const sizeClass = computed(() => (props.size === 'default' ? null : `avatar-${props.size}`));
</script>

<template>
  <span v-if="nobody || !handle" :class="['avatar more dk-nobody', sizeClass]" title="Unassigned"><IconUser /></span>
  <span v-else-if="agent" :class="['avatar c3 dk-agent', sizeClass]" :title="name"><IconBotMessageSquare /></span>
  <span v-else :class="['avatar', sizeClass]" :title="name">{{ initials }}</span>
</template>

<style scoped>
/* Avatars sit in flex rows that would otherwise left-align their initials */
.avatar {
  justify-content: center;
  align-items: center;
  line-height: 1;
  text-align: center;
}
.avatar .i {
  width: var(--avatar-icon-size, 13px);
  height: var(--avatar-icon-size, 13px);
}
.avatar-small {
  --avatar-icon-size: 10px;
  width: 16px;
  height: 16px;
  font-size: 7px;
  box-shadow: none;
}
.avatar-large {
  --avatar-icon-size: 17px;
  width: 32px;
  height: 32px;
  font-size: 12px;
}
</style>
