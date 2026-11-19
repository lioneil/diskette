<script setup>
import { computed, ref, useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import SlideGroup from '@/components/containers/SlideGroup.vue';
import Button from '@/components/controls/Button.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import FieldChip from './FieldChip.vue';
import TypeGlyph from './TypeGlyph.vue';
import { useFieldChip } from '@/composables/useFieldChip.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketBreadcrumbs } from '@/composables/useTicketBreadcrumbs.js';

// Where the ticket sits in the drawer header: its epic, its sprint and its own code, with the type glyph and a copy
// button. With write access the epic and the sprint are menus that move the ticket, and without it they link to the
// epic and to the board filtered by the sprint. An epic's header shows only its code, because an epic can be in no
// sprint and under no epic. The code crumb's glyph opens the type menu for a writer and is a plain named icon for a
// viewer. open() opens a crumb's menu from the keyboard.
const props = defineProps({
  /** The ticket whose location is shown. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Detail>} */ (Object), required: true },
  /** The ticket's write actions; without them the crumbs are links. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
  /** Copies the ticket's code, resolving to whether the copy worked. */
  copy: { type: /** @type {import('vue').PropType<() => Promise<boolean>>} */ (Function), required: true },
});

const epicChip = useTemplateRef('epicChip');
const sprintChip = useTemplateRef('sprintChip');
const { canWrite } = useMeta();
const typeTrigger = useTemplateRef('typeTrigger');
const { isEpic, epic, sprint, type, menus, pick, step, flushStep, open } = useTicketBreadcrumbs(
  () => props.ticket,
  props.writes,
  {
    epic: epicChip,
    sprint: sprintChip,
    type: ref(useFieldChip(typeTrigger)),
  },
);

const epicItems = computed(() => (canWrite.value && !isEpic.value ? menus.value.epic : null));
const epicLink = computed(() => (canWrite.value ? null : epic.value.link));
const sprintItems = computed(() => (canWrite.value ? menus.value.sprint : null));
const sprintLink = computed(() => (canWrite.value ? null : sprint.value.link));

defineExpose({ open });
</script>

<template>
  <SlideGroup :key="ticket.code" class="ticket-breadcrumbs">
    <Block tag="nav" aria-label="Ticket location" @focusout="flushStep">
      <List tag="ol" direction="row" gap="x-small">
        <template v-if="!isEpic">
          <Flex tag="li" align="center" gap="none">
            <FieldChip
              ref="epicChip"
              field="epic"
              variant="ghost"
              shortcut="Shift+E"
              open-on-arrow
              :class="['ticket-breadcrumbs-crumb', { 'ticket-breadcrumbs-unset': !ticket.parent }]"
              :label="epic.label"
              :items="epicItems"
              :to="epicLink"
              :read-only="!epicItems && !epicLink"
              @pick="pick('epic', $event)"
            >
              <template #prepend><TypeGlyph ticket-type="epic" size="default" :disabled="!ticket.parent" /></template>
              {{ epic.code || 'No epic' }}
            </FieldChip>
          </Flex>
          <Flex tag="li" align="center" gap="none" class="ticket-breadcrumbs-separator" aria-hidden="true"
            ><IconChevronRight size="small"
          /></Flex>
          <Flex tag="li" align="center" gap="none">
            <FieldChip
              ref="sprintChip"
              field="sprint"
              variant="ghost"
              shortcut="S"
              open-on-arrow
              :class="['ticket-breadcrumbs-crumb', { 'ticket-breadcrumbs-unset': !ticket.sprint }]"
              :label="sprint.label"
              :items="sprintItems"
              :to="sprintLink"
              :read-only="!sprintItems && !sprintLink"
              @pick="pick('sprint', $event)"
            >
              <template #prepend><IconTimer size="small" /></template>
              {{ sprint.code || 'No sprint' }}
            </FieldChip>
          </Flex>
          <Flex tag="li" align="center" gap="none" class="ticket-breadcrumbs-separator" aria-hidden="true"
            ><IconChevronRight size="small"
          /></Flex>
        </template>
        <Flex tag="li" align="center" gap="none" aria-current="page">
          <Flex tag="span" inline align="center" gap="x-small" class="ticket-breadcrumbs-crumb ticket-breadcrumbs-code">
            <DropMenu
              v-if="canWrite"
              :items="menus.type"
              role="menuitemradio"
              :keep-open="false"
              name="Type"
              @pick="pick('type', $event)"
              @step="step"
            >
              <template #trigger="{ open: shown, toggle, keys }">
                <Button
                  ref="typeTrigger"
                  icon
                  size="x-small"
                  :aria-label="type.label"
                  :title="`${type.label} (T)`"
                  aria-haspopup="menu"
                  :aria-expanded="shown"
                  aria-keyshortcuts="T"
                  @click="toggle"
                  @keydown="keys"
                >
                  <TypeGlyph :ticket-type="ticket.type" size="default" />
                </Button>
              </template>
              <template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>
            </DropMenu>
            <TypeGlyph
              v-else
              :ticket-type="ticket.type"
              size="default"
              role="img"
              :aria-label="type.label"
              :title="type.label"
            />
            {{ ticket.code }}
            <CopyButton size="x-small" title="Copy code" aria-label="Copy the ticket code" :copy="copy" />
          </Flex>
        </Flex>
      </List>
    </Block>
  </SlideGroup>
</template>

<style scoped>
.ticket-breadcrumbs {
  flex: 1;
}

.ticket-breadcrumbs :deep(.ticket-breadcrumbs-crumb) {
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ticket-breadcrumbs :deep(.ticket-breadcrumbs-unset) {
  --field-chip-prepend-color: var(--text-dim);
  color: var(--text-dim);
  font-weight: 400;
}

.ticket-breadcrumbs-code {
  padding: 2px 3px 2px 5px;
  min-height: 28px;
}

.ticket-breadcrumbs-separator {
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .ticket-breadcrumbs-code {
    min-height: 34px;
  }
}
</style>
