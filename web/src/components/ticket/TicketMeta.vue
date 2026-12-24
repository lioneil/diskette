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
import { makeVariantProps } from '@/props/makeVariantProps.js';
import { useTicketFields } from '@/composables/useTicketFields.js';
import { useTicketMeta } from '@/composables/useTicketMeta.js';

// The ticket's fields as a card of label and value rows, in a fixed order whether set or empty (status, priority,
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
  ...makeVariantProps({ variant: 'solid' }),
});

const rootBox = useTemplateRef('rootBox');
const root = computed(() => rootBox.value?.$el ?? null);
const popBox = useTemplateRef('popBox');
const pop = computed(() => popBox.value?.$el ?? null);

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
    :class="['ticket-meta', { 'ticket-meta-plain': props.variant === 'plain' }]"
    :rounded="props.variant === 'plain' ? 'none' : 'small'"
    :variant="props.variant"
    aria-label="Ticket fields"
    bg-color="surface"
    role="group"
    @focusout="flushStep"
  >
    <Flex direction="column" gap="small">
      <TicketMetaList :columns="columns">
        <DescriptionItem muted term="Status">
          <TicketStatus :ticket="ticket" :writes="writes" block flush />
        </DescriptionItem>
        <DescriptionItem muted term="Priority">
          <FieldChip
            :aria-label="names.priority"
            :items="canWrite ? menus.priority : null"
            :read-only="!canWrite"
            block
            field="priority"
            flush
            shortcut="P"
            variant="ghost"
            @pick="pick('priority', $event)"
            @step="step('priority', $event)"
          >
            <template v-if="ticket.priority" #prepend><PriorityMark :level="prio" /></template>
            <strong v-if="ticket.priority" class="ticket-meta-priority">{{ ticket.priority }}</strong>
            <Block v-else class="ticket-meta-placeholder" tag="span">No priority</Block>
          </FieldChip>
        </DescriptionItem>
        <DescriptionItem muted term="Assignee">
          <FieldChip
            :aria-label="names.assignee"
            :items="canWrite ? menus.assignee : null"
            :read-only="!canWrite"
            block
            field="assignee"
            flush
            search-aria-label="Search assignees"
            searchable
            shortcut="A"
            variant="ghost"
            @pick="pick('assignee', $event)"
            @step="step('assignee', $event)"
          >
            <template #prepend>
              <Avatar v-if="ticket.assignee" :handle="ticket.assignee" size="small" />
              <Avatar v-else nobody size="small" title="Unassigned" />
            </template>
            <template v-if="ticket.assignee">{{ ticket.assignee }}</template>
            <Block v-else class="ticket-meta-placeholder" tag="span">Unassigned</Block>
          </FieldChip>
        </DescriptionItem>

        <DescriptionItem v-for="c in chips" :key="c.field" :term="c.term" muted>
          <FieldChip
            :aria-label="c.label"
            :color="c.color"
            :expanded="shown?.field === c.field"
            :field="c.field"
            :read-only="!canWrite"
            :shortcut="c.field === 'labels' ? 'L' : null"
            block
            flush
            variant="ghost"
            @open="togglePop(c.field)"
          >
            <template v-if="c.field === 'due'" #prepend><IconCalendar size="small" /></template>
            <Flex v-if="c.field === 'labels' && !c.empty" gap="x-small" inline tag="span" wrap>
              <LabelChip v-for="l in ticket.labels" :key="l" :text="l" />
            </Flex>
            <Block v-else-if="c.empty" class="ticket-meta-placeholder" tag="span">{{ c.text }}</Block>
            <template v-else>{{ c.text }}</template>
          </FieldChip>
        </DescriptionItem>
      </TicketMetaList>

      <template v-if="stamps.length">
        <Divider />
        <TicketStamps :columns="columns" :ticket="ticket" />
      </template>
    </Flex>

    <Teleport to="body">
      <Transition name="ticket-meta-popover">
        <Popover
          v-if="shown"
          ref="popBox"
          :aria-label="popName"
          :left="popPos.left"
          :max-height="popPos.maxHeight"
          :top="popPos.top"
          class="ticket-meta-popover"
          open
          role="dialog"
          tabindex="-1"
          @keydown="popKey"
        >
          <template v-if="shown.field === 'points'">
            <TextField
              v-model="draft.points"
              :error-messages="pointsError"
              autocomplete="off"
              autofocus="select"
              inputmode="numeric"
              label="Points"
              min="0"
              placeholder="No points"
              step="1"
              type="number"
              @cancel="closePop(true)"
              @commit="savePoints"
            />
            <Flex class="ticket-meta-popover-actions" gap="small" justify="end">
              <Button @click="closePop(true)">Cancel</Button>
              <Button color="primary" variant="solid" @click="savePoints">Save</Button>
            </Flex>
          </template>

          <template v-else-if="shown.field === 'due'">
            <TextField
              v-model="draft.due"
              autofocus="select"
              hide-details
              label="Due date"
              type="date"
              @cancel="closePop(true)"
              @change="changeDue"
              @commit="saveDue"
              @keydown="keyDue"
              @pointerdown="pointerDue"
            />
            <Flex class="ticket-meta-popover-actions" gap="small" justify="end">
              <Button :disabled="!ticket.due" @click="clearDue">Clear date</Button>
              <Button color="primary" variant="solid" @click="saveDue">Done</Button>
            </Flex>
          </template>

          <template v-else>
            <strong class="ticket-meta-popover-title">Labels</strong>
            <Flex v-if="ticket.labels?.length" align="center" gap="small" wrap>
              <LabelChip v-for="l in ticket.labels" :key="l" :text="l" closable @close="removeLabel(l)" />
            </Flex>
            <TextField
              v-model="draft.label"
              aria-label="Add label"
              autocomplete="off"
              autofocus
              hide-details
              placeholder="Add label"
              spellcheck="false"
              @cancel="closePop(true)"
              @commit="addLabel(draft.label)"
            />
            <Flex class="ticket-meta-popover-actions" gap="small" justify="end">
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
