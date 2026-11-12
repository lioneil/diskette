<script setup>
import { computed, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import DescriptionItem from '@/components/containers/DescriptionItem.vue';
import Flex from '@/components/containers/Flex.vue';
import Popover from '@/components/containers/Popover.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Divider from '@/components/display/Divider.vue';
import Button from '@/components/controls/Button.vue';
import Avatar from '@/components/images/Avatar.vue';
import TextField from '@/components/controls/TextField.vue';
import IconCalendar from '@/components/icons/IconCalendar.vue';
import FieldChip from './FieldChip.vue';
import LabelChip from './LabelChip.vue';
import PriorityMark from './PriorityMark.vue';
import TicketMetaList from './TicketMetaList.vue';
import TicketStamps from './TicketStamps.vue';
import TicketStatus from './TicketStatus.vue';
import TypeGlyph from './TypeGlyph.vue';
import { makeVariantProps } from '@/props/makeVariantProps.js';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketFields } from '@/composables/useTicketFields.js';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The ticket's fields as a card of label and value rows, in a fixed order whether set or empty (type, status, priority,
// assignee, points, due date, labels), then, when the ticket has dates, a divider and the dates as the last rows. It
// holds one pair of label and value per row, two when columns is 2. With the `plain` variant it draws no box, border or
// padding, for a pane that has its own.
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
  /** The number of label and value pairs in a row of the card. */
  columns: { type: /** @type {import('vue').PropType<1 | 2>} */ (Number), default: 2 },
  ...makeVariantProps({ variant: { default: 'solid' } }),
});

const rootBox = useTemplateRef('rootBox');
const root = computed(() => rootBox.value?.$el ?? null);
const popBox = useTemplateRef('popBox');
const pop = computed(() => popBox.value?.$el ?? null);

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
} = useTicketFields(() => props.ticket, props.writes, { root, pop });

defineExpose({ openField });
</script>

<template>
  <Sheet
    ref="rootBox"
    :border="props.variant === 'solid'"
    :rounded="props.variant === 'plain' ? 'none' : 'small'"
    :variant="props.variant"
    bg-color="surface"
    role="group"
    aria-label="Ticket fields"
    :class="['ticket-meta', { 'ticket-meta-plain': props.variant === 'plain' }]"
    @focusout="flushStep"
  >
    <Flex direction="column" gap="small">
      <TicketMetaList :columns="columns">
        <DescriptionItem term="Type" muted>
          <FieldChip
            field="type"
            variant="ghost"
            flush
            block
            :label="names.type"
            :items="canWrite ? menus.type : null"
            :read-only="!canWrite"
            @pick="pick('type', $event)"
            @step="step('type', $event)"
          >
            <template #prepend><TypeGlyph :ticket-type="ticket.type" size="default" /></template>
            {{ cap(ticket.type) }}
          </FieldChip>
        </DescriptionItem>
        <DescriptionItem term="Status" muted>
          <TicketStatus :ticket="ticket" :writes="writes" flush block />
        </DescriptionItem>
        <DescriptionItem term="Priority" muted>
          <FieldChip
            field="priority"
            variant="ghost"
            flush
            block
            shortcut="P"
            :label="names.priority"
            :items="canWrite ? menus.priority : null"
            :read-only="!canWrite"
            @pick="pick('priority', $event)"
            @step="step('priority', $event)"
          >
            <template v-if="ticket.priority" #prepend><PriorityMark :level="prio" /></template>
            <strong v-if="ticket.priority" class="ticket-meta-priority">{{ ticket.priority }}</strong>
            <Block v-else tag="span" class="ticket-meta-placeholder">No priority</Block>
          </FieldChip>
        </DescriptionItem>
        <DescriptionItem term="Assignee" muted>
          <FieldChip
            field="assignee"
            variant="ghost"
            flush
            block
            shortcut="A"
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
            <Block v-else tag="span" class="ticket-meta-placeholder">Unassigned</Block>
          </FieldChip>
        </DescriptionItem>

        <DescriptionItem v-for="c in chips" :key="c.field" :term="c.term" muted>
          <FieldChip
            :color="c.color"
            variant="ghost"
            flush
            block
            :field="c.field"
            :label="c.label"
            :shortcut="c.field === 'labels' ? 'L' : null"
            :expanded="shown?.field === c.field"
            :read-only="!canWrite"
            @open="togglePop(c.field)"
          >
            <template v-if="c.field === 'due'" #prepend><IconCalendar size="small" /></template>
            <Flex v-if="c.field === 'labels' && !c.empty" tag="span" inline wrap gap="x-small">
              <LabelChip v-for="l in ticket.labels" :key="l" :label="l" />
            </Flex>
            <Block v-else-if="c.empty" tag="span" class="ticket-meta-placeholder">{{ c.text }}</Block>
            <template v-else>{{ c.text }}</template>
          </FieldChip>
        </DescriptionItem>
      </TicketMetaList>

      <template v-if="stamps.length">
        <Divider />
        <TicketStamps :ticket="ticket" :columns="columns" />
      </template>
    </Flex>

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
            <Flex justify="end" gap="small" class="ticket-meta-popover-actions">
              <Button @click="closePop(true)">Cancel</Button>
              <Button color="primary" variant="solid" @click="savePoints">Save</Button>
            </Flex>
          </template>

          <template v-else-if="shown.field === 'due'">
            <TextField
              v-model="draft.due"
              label="Due date"
              type="date"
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
              <Button color="primary" variant="solid" @click="saveDue">Done</Button>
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
              <Button color="primary" variant="solid" @click="closePop(true)">Done</Button>
            </Flex>
          </template>
        </Popover>
      </Transition>
    </Teleport>
  </Sheet>
</template>

<style scoped>
.ticket-meta {
  padding: 6px 12px;
}
.ticket-meta-plain {
  padding: 0;
  /* On a filled surface the chips' hover and open fills are one step deeper, the mix the default type's tint hover uses */
  --field-chip-hover: color-mix(in srgb, var(--hover), var(--border-strong));
}
.ticket-meta-placeholder {
  color: var(--text-dim);
}
.ticket-meta-priority {
  font-weight: 600;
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
</style>
