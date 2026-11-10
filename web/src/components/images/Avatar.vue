<script setup>
import { computed } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import IconBotMessageSquare from '@/components/icons/IconBotMessageSquare.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useAvatar } from '@/composables/useAvatar.js';

/** A team member's avatar. `nobody` shows the placeholder for an unassigned ticket or an unset identity. */
const props = defineProps({
  /** The handle of the team member the avatar stands for. */
  handle: { type: String, default: '' },
  /** Shows the placeholder for an unassigned ticket or an unset identity. */
  nobody: { type: Boolean, default: false },
  /** `small` (16px), `default` (24px) or `large` (32px). */
  size: { type: /** @type {import('vue').PropType<'small' | 'default' | 'large'>} */ (String), default: 'default' },
  /** Draws a ring in the surface color around the avatar, so it separates from the avatar beside it. */
  ring: { type: Boolean, default: true },
});

const { name, agent, initials } = useAvatar(() => props.handle);
const placeholder = computed(() => props.nobody || !props.handle);
const bgColor = computed(() => (placeholder.value ? 'surface-2' : 'primary-soft'));
const color = computed(() =>
  !placeholder.value && agent.value ? /** @type {const} */ ('warning') : /** @type {const} */ ('default'),
);
const iconSize = computed(() => ({ small: 'x-small', default: 'small', large: 'large' })[props.size]);
</script>

<template>
  <Sheet
    tag="span"
    :bg-color="bgColor"
    :color="color"
    :variant="color === 'warning' ? 'soft' : 'solid'"
    rounded="pill"
    :title="placeholder ? 'Unassigned' : name"
    :class="[
      'avatar',
      `avatar-${props.size}`,
      {
        'avatar-nobody': placeholder,
        'avatar-agent': !placeholder && agent,
        'avatar-ringless': !props.ring || props.size === 'small',
      },
    ]"
  >
    <Flex tag="span" align="center" justify="center" class="avatar-content">
      <IconUser v-if="placeholder" :size="iconSize" />
      <IconBotMessageSquare v-else-if="agent" :size="iconSize" />
      <template v-else>{{ initials }}</template>
    </Flex>
  </Sheet>
</template>

<style scoped>
.avatar {
  display: inline-block;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.02em;
  text-align: center;
  color: var(--primary);
  box-shadow: 0 0 0 2px var(--surface);
  user-select: none;
}
.avatar.avatar-nobody {
  color: var(--text-dim);
}
.avatar.avatar-agent {
  color: var(--color-label);
}
.avatar-small {
  width: 16px;
  height: 16px;
  font-size: 7px;
}
.avatar-large {
  width: 32px;
  height: 32px;
  font-size: 12px;
}
.avatar.avatar-ringless {
  box-shadow: none;
}
.avatar-content {
  width: 100%;
  height: 100%;
}
</style>
