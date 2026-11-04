<script setup>
import { useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/controls/Avatar.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import TextField from '@/components/controls/TextField.vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import IconCalendar from '@/components/icons/IconCalendar.vue';
import IconCornerDownRight from '@/components/icons/IconCornerDownRight.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import IconX from '@/components/icons/IconX.vue';
import FieldChip from './FieldChip.vue';
import PriorityMark from './PriorityMark.vue';
import TypeGlyph from './TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useLabels } from '@/composables/useLabels.js';
import { useTicketFields } from '@/composables/useTicketFields.js';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The ticket's fields as one wrapping row of chips under the title, then a quiet line of who opened it and when.
// The four core fields always show; the others show once set, and Add offers the ones still empty.
const props = defineProps({
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
});

const root = useTemplateRef('root');
const late = useTemplateRef('late');
const pop = useTemplateRef('pop');

const { columnDot, columnTitle } = useBoard();
const { formatDate, relativeTime, cap } = useFormat();
const { labelClass } = useLabels();
const { prio, stamps } = useTicketMeta(() => props.ticket);
const {
  canWrite,
  draft,
  menus,
  names,
  chips,
  pick,
  step,
  flushStep,
  lateItems,
  pickLate,
  add,
  openField,
  pop: shown,
  popPos,
  popName,
  pointsError,
  togglePop,
  closePop,
  popKey,
  savePoints,
  keyDue,
  pointerDue,
  changeDue,
  saveDue,
  clearDue,
  addLabel,
  removeLabel,
} = useTicketFields(() => props.ticket, props.writes, { root, late, pop });

defineExpose({ openField });
</script>

<template>
  <div ref="root" class="dk-fields" @focusout="flushStep">
    <div class="dk-props" role="group" aria-label="Ticket fields">
      <FieldChip
        field="type"
        :label="names.type"
        :items="canWrite ? menus.type : null"
        :read-only="!canWrite"
        @pick="pick('type', $event)"
        @step="step('type', $event)"
      >
        <span class="dk-slot"><TypeGlyph :type="ticket.type" /></span>
        <span class="dk-val">{{ cap(ticket.type) }}</span>
      </FieldChip>
      <FieldChip
        field="priority"
        :label="names.priority"
        :items="canWrite ? menus.priority : null"
        :read-only="!canWrite"
        @pick="pick('priority', $event)"
        @step="step('priority', $event)"
      >
        <span class="dk-slot"><PriorityMark :level="prio" /></span>
        <span class="dk-val"
          ><span class="dk-priority-value">{{ ticket.priority || 'None' }}</span></span
        >
      </FieldChip>
      <FieldChip
        field="column"
        :label="names.column"
        :items="canWrite ? menus.column : null"
        :read-only="!canWrite"
        @pick="pick('column', $event)"
        @step="step('column', $event)"
      >
        <span class="dk-slot"
          ><span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span
        ></span>
        <span class="dk-val">{{ columnTitle(ticket.column) }}</span>
      </FieldChip>
      <FieldChip
        field="assignee"
        :label="names.assignee"
        :items="canWrite ? menus.assignee : null"
        :read-only="!canWrite"
        @pick="pick('assignee', $event)"
        @step="step('assignee', $event)"
      >
        <span class="dk-slot">
          <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
          <Avatar v-else nobody title="Unassigned" />
        </span>
        <span v-if="ticket.assignee" class="dk-val">{{ ticket.assignee }}</span>
        <span v-else class="dk-val dim">Unassigned</span>
      </FieldChip>

      <FieldChip
        v-for="c in chips"
        :key="c.field"
        :class="c.tone"
        :field="c.field"
        :label="c.label"
        :items="canWrite && c.menu ? menus[c.menu] : null"
        :expanded="shown?.field === c.field"
        :read-only="!canWrite"
        :to="!canWrite && c.field === 'parent' ? `/board/${ticket.parent}` : null"
        @pick="pick(c.field, $event)"
        @step="step(c.field, $event)"
        @open="togglePop(c.field)"
      >
        <template v-if="c.field === 'labels'">
          <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l)]">{{ l }}</span>
        </template>
        <template v-else>
          <span v-if="c.field !== 'points'" class="dk-slot">
            <IconTimer v-if="c.field === 'sprint'" />
            <IconCalendar v-else-if="c.field === 'due'" />
            <IconCornerDownRight v-else />
          </span>
          <span class="dk-val">{{ c.text }}</span>
        </template>
      </FieldChip>

      <FieldChip
        v-if="canWrite && menus.add.length"
        class="dk-add"
        field="add"
        label="Add a field"
        :items="menus.add"
        role="menuitem"
        @pick="add"
      >
        <IconPlus class="s14" /><span>Add</span>
      </FieldChip>
    </div>

    <p class="dk-meta">
      <template v-for="(s, i) in stamps" :key="s.label">
        <span v-if="i" class="dk-sep" aria-hidden="true">&middot;</span>
        <span v-if="s.label === 'Opened' && ticket.reporter"
          ><Avatar :handle="ticket.reporter" />{{ ticket.reporter }} opened this
          <time :datetime="s.iso" :title="formatDate(s.iso)">{{ relativeTime(s.iso) }}</time></span
        >
        <span v-else
          >{{ s.label }} <time :datetime="s.iso" :title="formatDate(s.iso)">{{ relativeTime(s.iso) }}</time></span
        >
      </template>
    </p>

    <DropMenu v-if="canWrite" ref="late" :items="lateItems" role="menuitemradio" :keep-open="false" @pick="pickLate" />

    <Teleport to="body">
      <FadeTransition>
        <div
          v-if="shown"
          ref="pop"
          class="popover dk-pop"
          role="dialog"
          :aria-label="popName"
          tabindex="-1"
          :style="{ top: popPos.top + 'px', left: popPos.left + 'px', maxHeight: popPos.maxHeight + 'px' }"
          @keydown="popKey"
        >
          <template v-if="shown.field === 'points'">
            <TextField
              v-model="draft.points"
              label="Points"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              placeholder="No points"
              autocomplete="off"
              autofocus="select"
              :error-messages="pointsError"
              @commit="savePoints"
              @cancel="closePop(true)"
            />
            <div class="dk-pop-act">
              <Button @click="closePop(true)">Cancel</Button>
              <Button variant="primary" @click="savePoints">Save</Button>
            </div>
          </template>

          <template v-else-if="shown.field === 'due'">
            <TextField
              v-model="draft.due"
              label="Due date"
              type="date"
              autofocus="select"
              @keydown="keyDue"
              @pointerdown="pointerDue"
              @change="changeDue"
              @commit="saveDue"
              @cancel="closePop(true)"
            />
            <div class="dk-pop-act">
              <Button :disabled="!ticket.due" @click="clearDue">Clear date</Button>
              <Button variant="primary" @click="saveDue">Done</Button>
            </div>
          </template>

          <template v-else>
            <span class="field-label">Labels</span>
            <div v-if="ticket.labels?.length" class="dk-labels">
              <span v-for="l in ticket.labels" :key="l" :class="['label', labelClass(l), 'dk-chip']"
                >{{ l
                }}<Button variant="bare" class="dk-chip-x" :aria-label="`Remove label ${l}`" @click="removeLabel(l)">
                  <IconX /></Button
              ></span>
            </div>
            <TextField
              v-model="draft.label"
              placeholder="Add label"
              aria-label="Add label"
              autocomplete="off"
              spellcheck="false"
              autofocus
              @commit="addLabel(draft.label)"
              @cancel="closePop(true)"
            />
            <div class="dk-pop-act">
              <Button variant="primary" @click="closePop(true)">Done</Button>
            </div>
          </template>
        </div>
      </FadeTransition>
    </Teleport>
  </div>
</template>

<style scoped>
/* The chips wrap onto as many rows as they need */
.dk-props {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 8px;
}
.dk-props .dim {
  color: var(--text-dim);
}
.dk-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
.dk-slot .dk-type :deep(.i) {
  width: 15px;
  height: 15px;
}
.dk-slot > .i {
  width: 14px;
  height: 14px;
  color: var(--text-dim);
}
.dk-overdue .dk-slot > .i {
  color: var(--error);
}
.dk-slot .status-dot {
  width: 9px;
  height: 9px;
}
.dk-val {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dk-priority-value {
  font-weight: 600;
}
.dk-props .avatar {
  width: 16px;
  height: 16px;
  font-size: 7px;
  box-shadow: none;
}
.dk-props .avatar :deep(.i) {
  width: 10px;
  height: 10px;
}
.dk-labs .label {
  height: 22px;
}

/* One quiet line of who opened the ticket and when */
.dk-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 7px;
  margin: 0 0 16px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.dk-meta > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dk-meta .avatar {
  width: 16px;
  height: 16px;
  font-size: 7px;
  box-shadow: none;
}
.dk-meta .avatar :deep(.i) {
  width: 10px;
  height: 10px;
}
.dk-meta time {
  text-decoration: underline dotted color-mix(in srgb, var(--text-dim) 60%, transparent);
  text-underline-offset: 3px;
}

/* The popover for points, the due date and the labels */
.dk-pop {
  width: 280px;
  max-width: calc(100vw - 16px);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dk-pop:focus {
  outline: none;
}
.dk-pop.dk-entering {
  animation: dk-pop-in var(--dur-instant) var(--ease-out);
  transform-origin: top left;
}
.dk-pop.dk-leaving {
  animation: dk-fade-out 90ms var(--ease) forwards;
}
.dk-pop :deep(.input) {
  width: 100%;
}
.dk-pop-act {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 2px;
}
.dk-labels {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
}
.dk-chip {
  height: 22px;
  gap: 2px;
  padding-right: 2px;
}
.dk-chip-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  color: inherit;
  cursor: pointer;
  opacity: 0.7;
}
.dk-chip-x:hover,
.dk-chip-x:focus-visible {
  opacity: 1;
  background: color-mix(in srgb, currentColor 16%, transparent);
}
.dk-chip-x :deep(.i) {
  width: 12px;
  height: 12px;
}

@media (max-width: 760px) {
  .dk-meta {
    margin-bottom: 14px;
  }
}
</style>
