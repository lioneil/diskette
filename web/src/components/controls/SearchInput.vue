<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import IconSearch from '@/components/icons/IconSearch.vue'

const model = defineModel({ type: String, default: '' })
const input = ref(null)

// "/" jumps to the field unless the key is meant for something else.
function onKey(e) {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
  const el = e.target
  if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return
  e.preventDefault()
  input.value?.focus()
}

onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <span class="field-text sm dk-filter-text">
    <IconSearch />
    <input
      ref="input"
      v-model="model"
      placeholder="Filter by code or title"
      aria-label="Filter by code or title"
      autocomplete="off"
    />
    <span class="kbd" aria-hidden="true">/</span>
  </span>
</template>
