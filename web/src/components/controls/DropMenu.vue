<script setup>
import { nextTick, onBeforeUnmount, ref } from 'vue'
import IconCheck from '@/components/icons/IconCheck.vue'
import IconUser from '@/components/icons/IconUser.vue'
import Avatar from './Avatar.vue'
import FadeTransition from '@/components/animations/FadeTransition.vue'

// A menu that opens under its trigger. Items are { key, label, checked, handle? }; a handle leads
// the row with that person's avatar, which the tick replaces once the item is chosen.
const props = defineProps({
  items: { type: Array, required: true },
  role: { type: String, default: 'menuitemcheckbox' },
  // A checkbox menu stays open for more picks; a radio menu closes on the pick.
  keepOpen: { type: Boolean, default: true },
})
const emit = defineEmits(['pick'])

const open = ref(false)
const panel = ref(null)
const pos = ref({ top: 0, left: 0, maxHeight: 0 })
let anchor = null

function rows() {
  return [...(panel.value?.querySelectorAll('.mi') ?? [])]
}

function focusRow(i) {
  const list = rows()
  if (list.length) list[(i + list.length) % list.length].focus()
}

async function show(el) {
  anchor = el
  const r = el.getBoundingClientRect()
  pos.value = { top: r.bottom + 4, left: r.left, maxHeight: Math.max(160, window.innerHeight - r.bottom - 16) }
  open.value = true
  document.addEventListener('mousedown', outside)
  window.addEventListener('resize', dismiss)
  window.addEventListener('scroll', dismiss, true)
  await nextTick()
  const width = panel.value?.offsetWidth ?? 0
  pos.value.left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
  const checked = rows().findIndex((row) => row.getAttribute('aria-checked') === 'true')
  focusRow(props.role === 'menuitemradio' && checked >= 0 ? checked : 0)
}

function close(restore) {
  if (!open.value) return
  open.value = false
  unlisten()
  if (restore) anchor?.focus()
}

function unlisten() {
  document.removeEventListener('mousedown', outside)
  window.removeEventListener('resize', dismiss)
  window.removeEventListener('scroll', dismiss, true)
}

// The panel is positioned once under its button, so a resize or a scroll anywhere would strand it.
// Scrolling inside the panel itself (a long list) keeps it open.
function dismiss(e) {
  if (e.type === 'scroll' && panel.value?.contains(e.target)) return
  close(true)
}

function toggle(e) {
  if (open.value) close(true)
  else show(e.currentTarget)
}

function outside(e) {
  if (!panel.value?.contains(e.target) && !anchor?.contains(e.target)) close(false)
}

function pick(i) {
  emit('pick', props.items[i].key)
  if (props.keepOpen) nextTick(() => focusRow(i))
  else close(true)
}

function keydown(e) {
  const list = rows()
  const i = list.indexOf(document.activeElement)
  if (e.key === 'Escape') close(true)
  else if (e.key === 'ArrowDown') focusRow(i + 1)
  else if (e.key === 'ArrowUp') focusRow(i < 0 ? list.length - 1 : i - 1)
  else if (e.key === 'Home') focusRow(0)
  else if (e.key === 'End') focusRow(list.length - 1)
  else if (e.key === 'Tab') close(false)
  else return
  if (e.key !== 'Tab') e.preventDefault()
}

onBeforeUnmount(unlisten)
</script>

<template>
  <slot name="trigger" :open="open" :toggle="toggle" />
  <Teleport to="body">
    <FadeTransition>
      <div
        v-if="open"
        ref="panel"
        class="menu-panel dk-menu"
        role="menu"
        :style="{ top: pos.top + 'px', left: pos.left + 'px', maxHeight: pos.maxHeight + 'px', overflowY: 'auto' }"
        @keydown="keydown"
      >
        <button
          v-for="(it, i) in items"
          :key="it.key"
          :class="['mi', { 'dk-lead': it.handle || it.nobody }]"
          type="button"
          :role="role"
          :aria-checked="it.checked"
          tabindex="-1"
          @click="pick(i)"
        >
          <span class="check">
            <IconCheck v-if="it.checked" />
            <Avatar v-else-if="it.handle" :handle="it.handle" />
            <span v-else-if="it.nobody" class="avatar more dk-nobody" title="Unassigned"><IconUser /></span>
          </span>
          <span class="lbl">{{ it.label }}</span>
        </button>
      </div>
    </FadeTransition>
  </Teleport>
</template>
