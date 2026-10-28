<script setup>
import Icon from '../icons/Icon.vue'

defineProps({ type: { type: String, default: 'task' } })

const TYPE_ICON = { feature: 'lightbulb', task: 'square-check', bug: 'bug', epic: 'zap' }
</script>

<template>
  <span :class="['dk-type', type]"><Icon :name="TYPE_ICON[type] || 'square-check'" /></span>
</template>
