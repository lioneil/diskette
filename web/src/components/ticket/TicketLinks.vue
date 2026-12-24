<script setup>
import ColumnStatus from '@/components/board/ColumnStatus.vue';
import Block from '@/components/containers/Block.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Flex from '@/components/containers/Flex.vue';
import Grid from '@/components/containers/Grid.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import CloseButton from '@/components/controls/CloseButton.vue';
import SelectButton from '@/components/controls/SelectButton.vue';
import TextField from '@/components/controls/TextField.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import SectionHeader from './SectionHeader.vue';
import TicketLine from './TicketLine.vue';
import { useDrawerAdd } from '@/composables/useDrawerAdd.js';
import { useDrawerCollapse } from '@/composables/useDrawerCollapse.js';
import { useLinkPicker } from '@/composables/useLinkPicker.js';
import { useMeta } from '@/composables/useMeta.js';
import { useItems } from '@/composables/useItems.js';
import { useTicketLinks } from '@/composables/useTicketLinks.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

// The tickets this one is linked to, grouped by how they are linked. The type and column come from
// the board's list when that ticket is on it. Where the board may write, each link has a remove button and the
// heading's Add button opens a form to add one. The component renders the Links heading and the list.
const props = defineProps({
  ...makeItemsProps({
    /** The links of the ticket. */
    items: () => /** @type {import('@/api/tickets.js').Link[]} */ ([]),
    /** The key of a link that holds the linked ticket's code. */
    itemValue: 'code',
  }),
  /** The code of the ticket whose links these are. */
  code: { type: String, required: true },
  /** The ticket writes of the board; without them the links are read only. */
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
});

const links = useItems(props);

const { canWrite } = useMeta();
const { groups, unlink } = useTicketLinks(links, () => props.code, props.writes);
const {
  kinds,
  kindLabel,
  setKind,
  term,
  items: matches,
  isOpen,
  begin,
  toggle: toggleForm,
  choose,
  cancel,
  selected,
  select,
  onKeydown,
} = useLinkPicker(
  () => props.code,
  props.writes,
  () => props.items,
);

const { isCollapsed, toggle: toggleSection } = useDrawerCollapse();
const { addLink } = useDrawerAdd();
</script>

<template>
  <SectionHeader
    :collapsed="isCollapsed('links')"
    :count="links.length"
    controls="drawer-section-links"
    title="Links"
    @toggle="toggleSection('links')"
  >
    <template #actions>
      <Button
        v-if="canWrite && writes"
        id="add-link"
        :aria-controls="isOpen ? 'add-link-panel' : undefined"
        :aria-expanded="isOpen"
        aria-label="Add link"
        size="x-small"
        @click="addLink(isOpen, begin, toggleForm)"
      >
        <IconPlus /> Add
      </Button>
    </template>
  </SectionHeader>
  <Block v-show="!isCollapsed('links')" id="drawer-section-links" data-section="links">
    <Flex data-component="TicketLinks" direction="column" gap="default">
      <EmptyMessage v-if="!groups.length">No links yet.</EmptyMessage>
      <Flex v-for="g in groups" :key="g.kind" direction="column" gap="x-small">
        <p class="ticket-links-kind">{{ g.label }}</p>
        <Flex direction="column" gap="none">
          <Flex v-for="row in g.items" :key="row.value" align="center" class="ticket-links-row" gap="x-small">
            <router-link :to="`/board/${row.value}`" class="ticket-links-link">
              <TicketLine :ticket="{ code: row.value, title: row.title, type: row.raw.type }">
                <template #end>
                  <ColumnStatus v-if="row.raw.column" :column="row.raw.column" class="ticket-links-status" />
                </template>
              </TicketLine>
            </router-link>
            <CloseButton
              v-if="canWrite && writes"
              :aria-label="`Remove the link to ${row.value}`"
              class="ticket-links-unlink"
              size="x-small"
              @click="unlink($event, g.kind, row.value)"
            />
          </Flex>
        </Flex>
      </Flex>
      <template v-if="canWrite && writes">
        <Grid
          v-if="isOpen"
          id="add-link-panel"
          aria-label="Add a link"
          class="ticket-links-panel"
          gap="small"
          role="group"
          template="auto minmax(0, 1fr) auto"
        >
          <DropMenu :items="kinds" :keep-open="false" role="menuitemradio" @pick="setKind">
            <template #trigger="{ open: shown, toggle }">
              <SelectButton
                :expanded="shown"
                :value="kindLabel"
                aria-label="Kind of link"
                size="small"
                @click="toggle"
              />
            </template>
          </DropMenu>
          <TextField
            v-model="term"
            :aria-activedescendant="matches.length ? `link-option-${selected}` : undefined"
            aria-autocomplete="list"
            aria-controls="link-results"
            aria-expanded="true"
            aria-label="Search tickets to link"
            autocomplete="off"
            autofocus
            hide-details
            placeholder="Search by code or title"
            role="combobox"
            @cancel="cancel"
            @keydown="onKeydown"
          />
          <Button size="x-small" @click="cancel">Cancel</Button>
          <Sheet
            id="link-results"
            aria-label="Tickets"
            border
            class="ticket-links-results"
            role="listbox"
            rounded="control"
          >
            <Block
              v-for="(t, i) in matches"
              :id="`link-option-${i}`"
              :key="t.code"
              :aria-selected="i === selected"
              class="ticket-links-result"
              role="option"
              @click="choose(t.code)"
              @mousemove="select(i)"
            >
              <TicketLine :ticket="t">
                <template #end>
                  <ColumnStatus :column="t.column" class="ticket-links-status" />
                </template>
              </TicketLine>
            </Block>
            <EmptyMessage v-if="!matches.length" class="ticket-links-no-match" role="presentation">
              <template #icon><IconSearch size="large" /></template>
              No ticket matches.
            </EmptyMessage>
          </Sheet>
        </Grid>
      </template>
    </Flex>
  </Block>
</template>

<style scoped>
.ticket-links-kind {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
.ticket-links-row {
  margin: 0 -8px;
  border-radius: var(--radius-control);
}
.ticket-links-row:hover {
  background: var(--hover);
}
.ticket-links-link {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  border-radius: var(--radius-control);
  color: var(--text);
  text-decoration: none;
  font-size: var(--fs-md);
}
.ticket-links-status {
  flex-shrink: 0;
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.ticket-links-unlink {
  flex-shrink: 0;
  margin-right: var(--space-2);
  color: var(--text-dim);
}
.ticket-links-panel {
  align-items: center;
  margin-top: 10px;
}
.ticket-links-results {
  grid-column: 1 / -1;
  padding: 3px;
}
.ticket-links-result {
  padding: 6px 8px;
  border-radius: var(--radius-control);
  font-size: var(--fs-md);
  cursor: pointer;
}
.ticket-links-result[aria-selected='true'] {
  background: var(--accent-soft);
}
.ticket-links-no-match {
  padding: 8px;
}
@media (max-width: 760px) {
  .ticket-links-unlink {
    min-width: 28px;
    min-height: 28px;
  }
}
</style>
