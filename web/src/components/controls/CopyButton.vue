<script setup>
import { onBeforeUnmount, ref } from 'vue'
import IconCheck from '@/components/icons/IconCheck.vue'
import IconCopy from '@/components/icons/IconCopy.vue'

// An icon button that copies, then shows a check for a moment once the clipboard has the text.
// copy is a function resolving to whether the copy worked, as useCopy's do.
const props = defineProps({
  copy: { type: Function, required: true },
  icon: { type: Object, default: () => IconCopy },
})

const done = ref(false)
let timer = 0

async function onClick() {
  if (!(await props.copy())) return
  done.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (done.value = false), 1200)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button class="btn ghost icon-only dk-copy" :class="{ done }" type="button" @click.prevent.stop="onClick">
    <Transition name="dk-copy" mode="out-in">
      <IconCheck v-if="done" key="check" />
      <component :is="icon" v-else key="icon" />
    </Transition>
  </button>
</template>
