<script setup>
import icons from './icons.js'

defineProps({ name: { type: String, required: true } })
</script>

<template>
  <svg class="i" viewBox="0 0 24 24" aria-hidden="true" v-html="icons[name]" />
</template>
