<script setup>
import IconBotMessageSquare from '@/components/icons/IconBotMessageSquare.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useAvatar } from '@/composables/useAvatar.js';

// A team member's avatar. nobody shows the placeholder for an unassigned ticket or an unset identity.
const props = defineProps({
  handle: { type: String, default: '' },
  nobody: { type: Boolean, default: false },
});

const { name, agent, initials } = useAvatar(() => props.handle);
</script>

<template>
  <span v-if="nobody" class="avatar more dk-nobody"><IconUser /></span>
  <span v-else-if="agent" class="avatar c3 dk-agent" :title="name"><IconBotMessageSquare /></span>
  <span v-else class="avatar" :title="name">{{ initials }}</span>
</template>

<style scoped>
/* Avatars sit in flex rows that would otherwise left-align their initials */
.avatar {
  justify-content: center;
  align-items: center;
  line-height: 1;
  text-align: center;
}
.avatar.dk-agent .i,
.avatar.dk-nobody .i {
  width: 13px;
  height: 13px;
}
.avatar.lg.dk-agent .i,
.avatar.lg.dk-nobody .i {
  width: 17px;
  height: 17px;
}
</style>
