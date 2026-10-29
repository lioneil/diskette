<script setup>
import { useTemplateRef } from 'vue'
import { useMarkdown } from '@/composables/useMarkdown.js'

// Renders the Markdown of a ticket file into a host element. The text can hold raw HTML, so the
// composable sanitizes it before it is inserted.
const props = defineProps({
  source: { type: String, default: '' },
  // The project-relative path of the file the text came from, which relative links resolve against.
  path: { type: String, default: '' },
  // The tickets root, such as docs/dev.
  root: { type: String, default: '' },
})

const host = useTemplateRef('host')
const { onClick } = useMarkdown(props, host)
</script>

<template>
  <div ref="host" class="dk-md" :data-path="path" @click="onClick"></div>
</template>
