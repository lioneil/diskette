<script setup>
import IconBotMessageSquare from '@/components/icons/IconBotMessageSquare.vue'
import { useAvatar } from '@/composables/useAvatar.js'

const props = defineProps({ handle: { type: String, required: true } })

const { name, agent, initials } = useAvatar(() => props.handle)
</script>

<template>
  <span v-if="agent" class="avatar c3 dk-agent" :title="name"><IconBotMessageSquare /></span>
  <span v-else class="avatar" :title="name">{{ initials }}</span>
</template>
