<script setup>
import { computed } from 'vue'
import IconBotMessageSquare from '@/components/icons/IconBotMessageSquare.vue'
import { useMeta } from '../../composables/useMeta.js'

const props = defineProps({ handle: { type: String, required: true } })
const { meta } = useMeta()

const person = computed(() => meta.value?.team.find((m) => m.handle === props.handle))
const name = computed(() => person.value?.name || props.handle)
const agent = computed(() => person.value?.kind === 'agent')
const initials = computed(() => {
  const words = name.value.split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[1][0] : props.handle.slice(0, 2)
  return letters.toUpperCase()
})
</script>

<template>
  <span v-if="agent" class="avatar c3 dk-agent" :title="name"><IconBotMessageSquare /></span>
  <span v-else class="avatar" :title="name">{{ initials }}</span>
</template>
