<script setup>
import { computed, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Popover from '@/components/containers/Popover.vue';
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/images/Avatar.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import TextField from '@/components/controls/TextField.vue';
import IconCalendar from '@/components/icons/IconCalendar.vue';
import IconCornerDownRight from '@/components/icons/IconCornerDownRight.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import RelativeTime from '@/components/controls/RelativeTime.vue';
import FieldChip from './FieldChip.vue';
import LabelChip from './LabelChip.vue';
import PriorityMark from './PriorityMark.vue';
import TypeGlyph from './TypeGlyph.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketFields } from '@/composables/useTicketFields.js';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The ticket's fields as one wrapping row of chips under the title, then a quiet line of who opened it and when.
// The four core fields always show; the others show once set, and Add offers the ones still empty.
const props = defineProps({
  /** The ticket whose fields are shown. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The ticket's write actions; without them the chips are read-only. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
});

const rootBox = useTemplateRef('rootBox');
const root = computed(() => rootBox.value?.$el ?? null);
const late = useTemplateRef('late');
const popBox = useTemplateRef('popBox');
const pop = computed(() => popBox.value?.$el ?? null);

const { columnDot, columnTitle } = useBoard();
const { cap } = useFormat();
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
  <Block ref="rootBox" @focusout="flushStep">
    <Flex wrap gap="small" role="group" aria-label="Ticket fields" class="ticket-meta-fields">
      <FieldChip
        field="type"
        :label="names.type"
        :items="canWrite ? menus.type : null"
        :read-only="!canWrite"
        @pick="pick('type', $event)"
        @step="step('type', $event)"
      >
        <template #prepend><TypeGlyph :ticket-type="ticket.type" size="default" /></template>
        {{ cap(ticket.type) }}
      </FieldChip>
      <FieldChip
        field="priority"
        :label="names.priority"
        :items="canWrite ? menus.priority : null"
        :read-only="!canWrite"
        @pick="pick('priority', $event)"
        @step="step('priority', $event)"
      >
        <template #prepend><PriorityMark :level="prio" /></template>
        <strong class="ticket-meta-priority">{{ ticket.priority || 'None' }}</strong>
      </FieldChip>
      <FieldChip
        field="column"
        :label="names.column"
        :items="canWrite ? menus.column : null"
        :read-only="!canWrite"
        @pick="pick('column', $event)"
        @step="step('column', $event)"
      >
        <template #prepend><StatusDot :color="columnDot(ticket.column)" /></template>
        {{ columnTitle(ticket.column) }}
      </FieldChip>
      <FieldChip
        field="assignee"
        :label="names.assignee"
        :items="canWrite ? menus.assignee : null"
        :read-only="!canWrite"
        @pick="pick('assignee', $event)"
        @step="step('assignee', $event)"
      >
        <template #prepend>
          <Avatar v-if="ticket.assignee" :handle="ticket.assignee" size="small" />
          <Avatar v-else nobody title="Unassigned" size="small" />
        </template>
        <template v-if="ticket.assignee">{{ ticket.assignee }}</template>
        <Block v-else tag="span" class="ticket-meta-unassigned">Unassigned</Block>
      </FieldChip>

      <FieldChip
        v-for="c in chips"
        :key="c.field"
        :type="c.type"
        :variant="c.variant"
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
        <template v-if="c.field !== 'points' && c.field !== 'labels'" #prepend>
          <IconTimer v-if="c.field === 'sprint'" size="small" />
          <IconCalendar v-else-if="c.field === 'due'" size="small" />
          <IconCornerDownRight v-else size="small" />
        </template>
        <Flex v-if="c.field === 'labels'" tag="span" inline gap="x-small">
          <LabelChip v-for="l in ticket.labels" :key="l" :label="l" />
        </Flex>
        <template v-else>{{ c.text }}</template>
      </FieldChip>

      <FieldChip
        v-if="canWrite && menus.add.length"
        dashed
        field="add"
        label="Add a field"
        :items="menus.add"
        role="menuitem"
        @pick="add"
      >
        <template #prepend><IconPlus size="small" /></template>
        Add
      </FieldChip>
    </Flex>

    <Flex tag="p" wrap align="center" gap="small" class="ticket-meta-stamps">
      <template v-for="(s, i) in stamps" :key="s.label">
        <Block v-if="i" tag="span" aria-hidden="true">&middot;</Block>
        <Flex v-if="s.label === 'Opened' && ticket.reporter" tag="span" inline align="center" gap="x-small">
          <Avatar :handle="ticket.reporter" size="small" />
          {{ ticket.reporter }} opened this
          <RelativeTime class="ticket-meta-time" :iso="s.iso" />
        </Flex>
        <Flex v-else tag="span" inline align="center" gap="x-small">
          {{ s.label }}
          <RelativeTime class="ticket-meta-time" :iso="s.iso" />
        </Flex>
      </template>
    </Flex>

    <DropMenu v-if="canWrite" ref="late" :items="lateItems" role="menuitemradio" :keep-open="false" @pick="pickLate" />

    <Teleport to="body">
      <Transition name="ticket-meta-popover">
        <Popover
          v-if="shown"
          ref="popBox"
          open
          class="ticket-meta-popover"
          role="dialog"
          :aria-label="popName"
          tabindex="-1"
          :top="popPos.top"
          :left="popPos.left"
          :max-height="popPos.maxHeight"
          @keydown="popKey"
        >
          <template v-if="shown.field === 'points'">
            <TextField
              v-model="draft.points"
              label="Points"
              input-type="number"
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
            <Flex justify="end" gap="small" class="ticket-meta-popover-actions">
              <Button @click="closePop(true)">Cancel</Button>
              <Button type="primary" variant="solid" @click="savePoints">Save</Button>
            </Flex>
          </template>

          <template v-else-if="shown.field === 'due'">
            <TextField
              v-model="draft.due"
              label="Due date"
              input-type="date"
              hide-details
              autofocus="select"
              @keydown="keyDue"
              @pointerdown="pointerDue"
              @change="changeDue"
              @commit="saveDue"
              @cancel="closePop(true)"
            />
            <Flex justify="end" gap="small" class="ticket-meta-popover-actions">
              <Button :disabled="!ticket.due" @click="clearDue">Clear date</Button>
              <Button type="primary" variant="solid" @click="saveDue">Done</Button>
            </Flex>
          </template>

          <template v-else>
            <strong class="ticket-meta-popover-title">Labels</strong>
            <Flex v-if="ticket.labels?.length" wrap align="center" gap="small">
              <LabelChip v-for="l in ticket.labels" :key="l" :label="l" closable @close="removeLabel(l)" />
            </Flex>
            <TextField
              v-model="draft.label"
              placeholder="Add label"
              hide-details
              aria-label="Add label"
              autocomplete="off"
              spellcheck="false"
              autofocus
              @commit="addLabel(draft.label)"
              @cancel="closePop(true)"
            />
            <Flex justify="end" gap="small" class="ticket-meta-popover-actions">
              <Button type="primary" variant="solid" @click="closePop(true)">Done</Button>
            </Flex>
          </template>
        </Popover>
      </Transition>
    </Teleport>
  </Block>
</template>

<style scoped>
.ticket-meta-fields {
  margin: 0 0 8px;
}
.ticket-meta-unassigned {
  color: var(--text-dim);
}
.ticket-meta-priority {
  font-weight: 600;
}

/* One quiet line of who opened the ticket and when */
.ticket-meta-stamps {
  margin: 0 0 16px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.ticket-meta-time {
  text-decoration: underline dotted color-mix(in srgb, var(--text-dim) 60%, transparent);
  text-underline-offset: 3px;
}

/* The popover for points, the due date and the labels */
.ticket-meta-popover {
  width: 280px;
  max-width: calc(100vw - 16px);
}
.ticket-meta-popover:focus {
  outline: none;
}
.ticket-meta-popover-leave-active {
  animation: fade-out 90ms var(--ease) forwards;
}
.ticket-meta-popover-title {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text);
}
.ticket-meta-popover-actions {
  margin-top: 2px;
}

@media (max-width: 760px) {
  .ticket-meta-stamps {
    margin-bottom: 14px;
  }
}
</style>
