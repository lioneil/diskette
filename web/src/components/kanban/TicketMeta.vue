<script setup>
import { computed } from 'vue'
import Icon from '../icons/Icon.vue'
import Avatar from '../controls/Avatar.vue'
import TypeGlyph from './TypeGlyph.vue'
import { useBoard } from '../../composables/useBoard.js'
import { columnDot, columnTitle } from '../../lib/columns.js'
import { formatDate, formatDay, relativeTime } from '../../lib/dates.js'
import { labelClass } from '../../lib/labels.js'

// The ticket's fields as a grid. Each value is a glyph in a fixed-width slot, then its text, so
// every row's glyph sits on one line. A row shows only when its field is set.
const props = defineProps({ ticket: { type: Object, required: true } })

const { tickets } = useBoard()

const prio = computed(() => props.ticket.priority?.toLowerCase())
const parent = computed(() => tickets.value.find((t) => t.code === props.ticket.parent))
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const stamps = computed(() =>
  [
    ['Created', props.ticket.created],
    ['Updated', props.ticket.updated],
    ['Resolved', props.ticket.resolved],
  ].filter(([, iso]) => iso),
)
</script>

<template>
  <dl class="kd-grid">
    <dt>Type</dt>
    <dd><span class="dk-pick dk-static"><span class="dk-slot"><TypeGlyph :type="ticket.type" /></span><span class="dk-val">{{ cap(ticket.type) }}</span></span></dd>

    <template v-if="ticket.priority">
      <dt>Priority</dt>
      <dd>
        <span class="dk-pick dk-static">
          <span class="dk-slot"><span :class="['prio', prio, 'dk-sq']" aria-hidden="true"></span></span>
          <span class="dk-val"><span :class="['prio', prio, 'dk-nosq']">{{ ticket.priority }}</span></span>
        </span>
      </dd>
    </template>

    <dt>Column</dt>
    <dd>
      <span class="dk-pick dk-static">
        <span class="dk-slot"><span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span></span>
        <span class="dk-val">{{ columnTitle(ticket.column) }}</span>
      </span>
    </dd>

    <dt>Assignee</dt>
    <dd>
      <span class="dk-pick dk-static">
        <span class="dk-slot">
          <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
          <span v-else class="avatar more dk-nobody" title="Unassigned"><Icon name="user" /></span>
        </span>
        <span v-if="ticket.assignee" class="dk-val">{{ ticket.assignee }}</span>
        <span v-else class="dk-val dim">Unassigned</span>
      </span>
    </dd>

    <template v-if="ticket.reporter">
      <dt>Reporter</dt>
      <dd><span class="dk-pick dk-static"><span class="dk-slot"><Avatar :handle="ticket.reporter" /></span><span class="dk-val">{{ ticket.reporter }}</span></span></dd>
    </template>

    <template v-if="ticket.points">
      <dt>Points</dt>
      <dd>{{ ticket.points }}</dd>
    </template>

    <template v-if="ticket.sprint">
      <dt>Sprint</dt>
      <dd>{{ ticket.sprint }}</dd>
    </template>

    <template v-if="ticket.parent">
      <dt>Parent</dt>
      <dd>
        <router-link :to="`/board/${ticket.parent}`">{{ ticket.parent }}<template v-if="parent"> {{ parent.title }}</template></router-link>
      </dd>
    </template>

    <template v-if="ticket.labels?.length">
      <dt>Labels</dt>
      <dd><span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l)]">{{ l }}</span></dd>
    </template>

    <template v-if="ticket.due">
      <dt>Due</dt>
      <dd>{{ formatDay(ticket.due) }}</dd>
    </template>

    <template v-for="[label, iso] in stamps" :key="label">
      <dt>{{ label }}</dt>
      <dd>{{ formatDate(iso) }} <span class="dim">({{ relativeTime(iso) }})</span></dd>
    </template>
  </dl>
</template>
