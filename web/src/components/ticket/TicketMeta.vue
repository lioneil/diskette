<script setup>
import IconUser from '@/components/icons/IconUser.vue';
import Avatar from '@/components/controls/Avatar.vue';
import TypeGlyph from './TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useLabels } from '@/composables/useLabels.js';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The ticket's fields as a grid. Each value is a glyph in a fixed-width slot, then its text, so
// every row's glyph sits on one line. A row shows only when its field is set.
const props = defineProps({ ticket: { type: Object, required: true } });

const { columnDot, columnTitle } = useBoard();
const { formatDate, formatDay, relativeTime, cap } = useFormat();
const { labelClass } = useLabels();
const { prio, parent, stamps } = useTicketMeta(() => props.ticket);
</script>

<template>
  <dl class="kd-grid">
    <dt>Type</dt>
    <dd>
      <span class="dk-pick dk-static"
        ><span class="dk-slot"><TypeGlyph :type="ticket.type" /></span
        ><span class="dk-val">{{ cap(ticket.type) }}</span></span
      >
    </dd>

    <template v-if="ticket.priority">
      <dt>Priority</dt>
      <dd>
        <span class="dk-pick dk-static">
          <span class="dk-slot"><span :class="['prio', prio, 'dk-sq']" aria-hidden="true"></span></span>
          <span class="dk-val"
            ><span :class="['prio', prio, 'dk-nosq']">{{ ticket.priority }}</span></span
          >
        </span>
      </dd>
    </template>

    <dt>Column</dt>
    <dd>
      <span class="dk-pick dk-static">
        <span class="dk-slot"
          ><span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span
        ></span>
        <span class="dk-val">{{ columnTitle(ticket.column) }}</span>
      </span>
    </dd>

    <dt>Assignee</dt>
    <dd>
      <span class="dk-pick dk-static">
        <span class="dk-slot">
          <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
          <span v-else class="avatar more dk-nobody" title="Unassigned"><IconUser /></span>
        </span>
        <span v-if="ticket.assignee" class="dk-val">{{ ticket.assignee }}</span>
        <span v-else class="dk-val dim">Unassigned</span>
      </span>
    </dd>

    <template v-if="ticket.reporter">
      <dt>Reporter</dt>
      <dd>
        <span class="dk-pick dk-static"
          ><span class="dk-slot"><Avatar :handle="ticket.reporter" /></span
          ><span class="dk-val">{{ ticket.reporter }}</span></span
        >
      </dd>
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
        <router-link :to="`/board/${ticket.parent}`"
          >{{ ticket.parent }}<template v-if="parent"> {{ parent.title }}</template></router-link
        >
      </dd>
    </template>

    <template v-if="ticket.labels?.length">
      <dt>Labels</dt>
      <dd>
        <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l)]">{{ l }}</span>
      </dd>
    </template>

    <template v-if="ticket.due">
      <dt>Due</dt>
      <dd>{{ formatDay(ticket.due) }}</dd>
    </template>

    <template v-for="[label, iso] in stamps" :key="label">
      <dt>{{ label }}</dt>
      <dd>
        {{ formatDate(iso) }} <span class="dim">({{ relativeTime(iso) }})</span>
      </dd>
    </template>
  </dl>
</template>

<style scoped>
/* A field value: the text of a field that changes later, so for now it carries no frame */
.dk-pick {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 30px;
  margin: -4px 0 -4px -9px;
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
}
.dk-pick .dim {
  color: var(--text-dim);
}
.dk-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}
.dk-slot .dk-type :deep(.i) {
  width: 16px;
  height: 16px;
}
.dk-slot .status-dot {
  width: 9px;
  height: 9px;
}
.dk-val {
  min-width: 0;
}
.prio.dk-sq {
  gap: 0;
}
.prio.dk-nosq::before {
  display: none;
}
.avatar.dk-nobody .i {
  width: 13px;
  height: 13px;
}
</style>
