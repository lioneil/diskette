<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '../icons/Icon.vue'
import Avatar from '../controls/Avatar.vue'

const props = defineProps({
  ticket: { type: Object, required: true },
  resolved: { type: Boolean, default: false },
})

const route = useRoute()
const TYPE_ICON = { feature: 'lightbulb', task: 'square-check', bug: 'bug', epic: 'zap' }
// Gesso's label tints; a label outside them takes one of its own by a stable hash of the name.
const LABEL_CLASSES = ['editor', 'bug', 'models', 'ux', 'infra']

function labelClass(name) {
  if (LABEL_CLASSES.includes(name)) return name
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return LABEL_CLASSES[h % LABEL_CLASSES.length]
}

const selected = computed(() => route.params.code === props.ticket.code)
</script>

<template>
<div role="listitem">
  <router-link
    :to="`/board/${ticket.code}`"
    class="kcard"
    :class="{ done: resolved, selected }"
    :data-code="ticket.code"
  >
    <div class="k-top">
      <span :class="['dk-type', ticket.type]"><Icon :name="TYPE_ICON[ticket.type] || 'square-check'" /></span>
      <span>{{ ticket.code }}</span>
      <span class="grow"></span>
      <span v-if="ticket.points" class="base-tag" :title="`${ticket.points} points`">{{ ticket.points }}</span>
    </div>
    <p class="k-title">{{ ticket.title }}</p>
    <div v-if="ticket.labels?.length" class="k-labels">
      <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l)]">{{ l }}</span>
    </div>
    <div class="k-meta">
      <span :class="['prio', ticket.priority?.toLowerCase()]">{{ ticket.priority }}</span>
      <span v-if="ticket.sprint" class="dk-sprint"><Icon name="timer" />{{ ticket.sprint }}</span>
      <span v-if="ticket.comment_count" :title="`${ticket.comment_count} comments`"><Icon name="message-square" />{{ ticket.comment_count }}</span>
      <span v-if="ticket.doc_count" :title="`${ticket.doc_count} documents`"><Icon name="file-text" />{{ ticket.doc_count }}</span>
      <span class="grow"></span>
      <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
    </div>
  </router-link>
</div>
</template>
