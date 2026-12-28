<script setup>
/**
 * A ticket's card in a lane: the first image in its body as a cover, its type, code, points, title, labels, sprint,
 * counts and assignee, linking to the ticket. The sprint is left out while a sprint is active, since the board then
 * lists only that sprint's tickets.
 * It opens the ticket's menu by a right click, the Menu key, Shift+F10 or a long press, and keeps a ring while that
 * menu is open. A writer selects it with a Ctrl, Command or Shift click, or with a tap at a phone width while a card
 * is selected; a selected card takes the accent fill and says "selected" to a screen reader alone. While a selection
 * is dragged, the other selected cards fade in place, and the lifted copy of a selected card is a stack with a badge
 * that says how many cards go with it.
 */
import { computed, useTemplateRef } from 'vue';
import Badge from '@/components/feedback/Badge.vue';
import Block from '@/components/containers/Block.vue';
import CountStat from './CountStat.vue';
import Flex from '@/components/containers/Flex.vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import IconMessageSquare from '@/components/icons/IconMessageSquare.vue';
import IconTimer from '@/components/icons/IconTimer.vue';
import Avatar from '@/components/images/Avatar.vue';
import DueDate from '@/components/ticket/DueDate.vue';
import LabelChip from '@/components/ticket/LabelChip.vue';
import ListItem from '@/components/containers/ListItem.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import Sheet from '@/components/containers/Sheet.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import { useAvatar } from '@/composables/useAvatar.js';
import { useBoardDrag } from '@/composables/useBoardDrag.js';
import { useBoardSprint } from '@/composables/useBoardSprint.js';
import { useCardSelect } from '@/composables/useCardSelect.js';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useContextMenu } from '@/composables/useContextMenu.js';
import { useFormat } from '@/composables/useFormat.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useTicketContextMenu } from '@/composables/useTicketContextMenu.js';
import { useTicketCover } from '@/composables/useTicketCover.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const props = defineProps({
  /** The ticket the card shows. */
  ticket: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Ticket>} */ (Object), required: true },
});

const { code } = useTicketRoute();
const { cap, count } = useFormat();
const { isUsingSprints } = useSprintsSetting();
const { sprint } = useBoardSprint();
const { name } = useAvatar(() => props.ticket.assignee);

const cardRef = useTemplateRef('card');
const element = useComponentElement(cardRef);
const { menuFor, isOpenFor } = useTicketContextMenu();
const { onContextmenu, onKeydown } = useContextMenu(() => menuFor(props.ticket.code), element);
const select = useCardSelect(
  () => props.ticket.code,
  (point) => menuFor(props.ticket.code).show(element.value, element.value, point),
);

const { isFaded } = useBoardDrag();
const isCardFaded = computed(() => isFaded(props.ticket.code));
const isOpen = computed(() => code.value === props.ticket.code);
/** The ticket's points as a phrase, "1 point" or "3 points", for the badge's tooltip and the card's name. */
const pointsLabel = computed(() => count(props.ticket.points, 'point'));
const { cover, onError: onCoverError } = useTicketCover(() => props.ticket);
</script>

<template>
  <ListItem :data-code="ticket.code">
    <Sheet
      ref="card"
      :class="[
        'kanban-card',
        {
          'kanban-card-open': isOpen,
          'kanban-card-selected': select.isSelected.value,
          'kanban-card-faded': isCardFaded,
          'kanban-card-menu-open': isOpenFor(ticket.code),
        },
      ]"
      :data-card="ticket.code"
      :to="`/board/${ticket.code}`"
      border
      rounded="small"
      tag="router-link"
      v-bind="select.pressAttrs"
      @contextmenu="onContextmenu"
      @keydown="onKeydown"
      @mousedown="select.onMousedown"
    >
      <Badge
        v-if="select.hasOthers.value"
        aria-hidden="true"
        class="kanban-card-count"
        color="primary"
        variant="solid"
        >{{ select.count.value }}</Badge
      >
      <Flex direction="column" gap="small">
        <img
          v-if="cover"
          :src="cover"
          alt=""
          class="kanban-card-cover"
          draggable="false"
          loading="lazy"
          @error="onCoverError"
        />
        <Flex align="center" class="kanban-card-top" gap="small" justify="space-between">
          <Flex align="center" gap="small" tag="span">
            <TypeGlyph :ticket-type="ticket.type" />
            <VisuallyHidden>{{ cap(ticket.type) }}</VisuallyHidden>
            {{ ticket.code }}
          </Flex>
          <Flex align="center" gap="small" tag="span">
            <DueDate :ticket="ticket" />
            <Badge v-if="ticket.points" :title="pointsLabel" aria-hidden="true">{{ ticket.points }}</Badge>
            <VisuallyHidden v-if="ticket.points">{{ pointsLabel }}</VisuallyHidden>
          </Flex>
        </Flex>
        <p class="kanban-card-title">{{ ticket.title }}</p>
        <Flex v-if="ticket.labels?.length" gap="x-small" wrap>
          <LabelChip v-for="l in ticket.labels" :key="l" :text="l" size="small" />
        </Flex>
        <Flex align="center" class="kanban-card-meta" gap="default" justify="space-between">
          <Flex align="center" class="kanban-card-stats" gap="default" tag="span">
            <PriorityMark :level="ticket.priority" :text="ticket.priority" />
            <Flex
              v-if="ticket.sprint && isUsingSprints && !sprint"
              :title="ticket.sprint"
              align="center"
              class="kanban-card-sprint"
              gap="x-small"
              tag="span"
            >
              <IconTimer size="small" />
              <Block class="kanban-card-sprint-name" tag="span">{{ ticket.sprint }}</Block>
            </Flex>
            <CountStat
              v-if="ticket.comment_count"
              :aria-label="count(ticket.comment_count, 'comment')"
              :count="ticket.comment_count"
            >
              <template #icon><IconMessageSquare size="small" /></template>
            </CountStat>
            <CountStat
              v-if="ticket.doc_count"
              :aria-label="count(ticket.doc_count, 'document')"
              :count="ticket.doc_count"
            >
              <template #icon><IconFileText size="small" /></template>
            </CountStat>
          </Flex>
          <Avatar v-if="ticket.assignee" :faded="isCardFaded" :handle="ticket.assignee" aria-hidden="true" />
          <VisuallyHidden v-if="ticket.assignee">assigned to {{ name }}</VisuallyHidden>
        </Flex>
        <VisuallyHidden v-if="select.isSelected.value">selected</VisuallyHidden>
      </Flex>
    </Sheet>
  </ListItem>
</template>

<style scoped>
.kanban-card {
  display: block;
  position: relative;
  padding: 10px 12px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition:
    box-shadow var(--dur-instant) var(--ease),
    border-color var(--dur-instant) var(--ease),
    transform var(--dur) var(--ease-out),
    opacity var(--dur-instant);
}
.kanban-card:hover {
  border-color: var(--border-strong);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.08);
}
.kanban-card.kanban-card-open {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.kanban-card.kanban-card-selected {
  --due-date-mix: 35%;
  background: var(--accent-soft);
}
.kanban-card.kanban-card-selected:hover,
.kanban-card.kanban-card-selected.kanban-card-menu-open {
  background: color-mix(in srgb, var(--accent) 14%, var(--accent-soft));
}
/* The card its menu is open for keeps the focus ring, as the focus moves into the menu */
.kanban-card.kanban-card-menu-open {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

.kanban-card-top,
.kanban-card-meta {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

/* The priority icon is 14px on a card */
.kanban-card-meta {
  --priority-size: 14px;
  white-space: nowrap;
}

/* The cover reaches the card's top, left and right edges past its padding, keeps its shape up to a fixed height and is
   cropped past it. Its top corners follow the card's, inside the card's 1px border. */
.kanban-card-cover {
  display: block;
  width: calc(100% + 24px);
  max-width: none;
  max-height: 160px;
  margin: -10px -12px 0;
  object-fit: cover;
  border-radius: calc(var(--radius-sm) - 1px) calc(var(--radius-sm) - 1px) 0 0;
}

.kanban-card-title {
  margin: 0;
  font-size: var(--fs-md);
  line-height: 1.4;
  color: var(--text);
  font-weight: 500;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* A long sprint name gives way first, ending in an ellipsis, so the lane keeps its width */
.kanban-card-stats {
  min-width: 0;
}
.kanban-card-stats > :not(.kanban-card-sprint) {
  flex-shrink: 0;
}
.kanban-card-sprint {
  min-width: 0;
}
.kanban-card-sprint-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* SortableJS puts these classes on the card's list item while it is dragged */
.kanban-card-ghost > .kanban-card,
.kanban-card-ghost > .kanban-card.kanban-card-selected:hover {
  opacity: 1;
  background: rgba(var(--accent-rgb), 0.06);
  border-width: 1.5px;
  border-style: dashed;
  border-color: var(--accent);
  box-shadow: none;
}
.kanban-card-ghost > .kanban-card > * {
  opacity: 0;
}
.kanban-card-chosen > .kanban-card {
  border-color: var(--accent);
  box-shadow: var(--shadow-float);
}
/* The other selected cards of a drag lose their fill and shadow and dim their text and icons */
.kanban-card.kanban-card-selected.kanban-card-faded {
  background: transparent;
  box-shadow: none;
}
.kanban-card-faded .kanban-card-title {
  color: var(--text-dim);
}
.kanban-card-faded .kanban-card-top :deep(svg),
.kanban-card-faded .kanban-card-meta :deep(svg) {
  opacity: 0.5;
}

/* The count shows only on the lifted copy */
.kanban-card > .kanban-card-count {
  display: none;
  position: absolute;
  top: -9px;
  right: -7px;
  min-width: 22px;
  height: 22px;
  border-radius: var(--radius-pill);
  font-size: var(--fs-xs);
  box-shadow: 0 0 0 2px var(--surface);
}

/* The lifted copy is opaque and has no list marker, as it is drawn outside the lane's list. SortableJS places it with
   a transform and an opacity set inline, so the tilt is on the card inside it. */
.kanban-card-drag {
  list-style: none;
  opacity: 1 !important;
}
.kanban-card-drag > .kanban-card {
  box-shadow: var(--shadow-float);
  transform: rotate(-1.5deg);
}
.kanban-card-drag > .kanban-card > .kanban-card-count {
  display: inline-flex;
}

/* A copy that holds a count stands on two more cards */
.kanban-card-drag:has(.kanban-card-count)::before,
.kanban-card-drag:has(.kanban-card-count)::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
}
.kanban-card-drag:has(.kanban-card-count)::before {
  transform: translate(10px, 10px) rotate(-1.5deg);
}
.kanban-card-drag:has(.kanban-card-count)::after {
  transform: translate(5px, 5px) rotate(-1.5deg);
}
.kanban-card-drag:has(.kanban-card-count) > .kanban-card {
  z-index: 1;
}
</style>
