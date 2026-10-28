<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '../icons/Icon.vue'
import Avatar from '../controls/Avatar.vue'
import TypeGlyph from './TypeGlyph.vue'
import { labelClass } from '../../lib/labels.js'

const props = defineProps({
  ticket: { type: Object, required: true },
  resolved: { type: Boolean, default: false },
})

const route = useRoute()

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
      <TypeGlyph :type="ticket.type" />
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
