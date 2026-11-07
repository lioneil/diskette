<script setup>
import ColumnStatus from '@/components/board/ColumnStatus.vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import TextField from '@/components/controls/TextField.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import SectionEmpty from './SectionEmpty.vue';
import SectionHeader from './SectionHeader.vue';
import { useLinkPicker } from '@/composables/useLinkPicker.js';
import { useMeta } from '@/composables/useMeta.js';
import { useItems } from '@/composables/useItems.js';
import { useTicketLinks } from '@/composables/useTicketLinks.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

// The tickets this one is linked to, grouped by how they are linked. The type and column come from
// the board's list when that ticket is on it. Where the board may write, each link has a remove button and the
// heading's Add button opens a form to add one. The component renders the Links heading and the list.
const props = defineProps(
  makeItemsProps({
    /** The links of the ticket. */
    items: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Link[]>} */ (Array), required: true },
    /** The key of a link that holds the linked ticket's code. */
    itemValue: { type: String, default: 'code' },
    code: { type: String, required: true },
    writes: {
      type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
        Object
      ),
      default: null,
    },
  }),
);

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
</script>

<template>
  <SectionHeader title="Links" :count="links.length">
    <template #actions>
      <Button
        v-if="canWrite && writes"
        id="add-link"
        size="x-small"
        class="section-add"
        aria-label="Add link"
        :aria-expanded="isOpen"
        :aria-controls="isOpen ? 'add-link-panel' : undefined"
        @click="toggleForm"
      >
        <IconPlus /> Add
      </Button>
    </template>
  </SectionHeader>
  <div class="dk-links">
    <SectionEmpty v-if="!groups.length">No links yet.</SectionEmpty>
    <div v-for="g in groups" :key="g.kind">
      <p class="dk-links-kind">{{ g.label }}</p>
      <div v-for="row in g.items" :key="row.value" class="dk-link-row">
        <router-link :to="`/board/${row.value}`" class="dk-link">
          <TypeGlyph v-if="row.raw.type" :type="row.raw.type" />
          <span class="code">{{ row.value }}</span>
          <span class="t">{{ row.title }}</span>
          <ColumnStatus v-if="row.raw.column" class="col" :column="row.raw.column" />
        </router-link>
        <Button
          v-if="canWrite && writes"
          icon
          size="x-small"
          class="dk-unlink"
          :aria-label="`Remove the link to ${row.value}`"
          @click="unlink($event, g.kind, row.value)"
        >
          <IconX />
        </Button>
      </div>
    </div>
    <template v-if="canWrite && writes">
      <div v-if="isOpen" id="add-link-panel" class="dk-link-panel" role="group" aria-label="Add a link">
        <DropMenu :items="kinds" role="menuitemradio" :keep-open="false" @pick="setKind">
          <template #trigger="{ open: shown, toggle }">
            <Button
              variant="bare"
              class="select dk-kind"
              aria-haspopup="menu"
              :aria-expanded="shown"
              aria-label="Kind of link"
              @click="toggle"
            >
              {{ kindLabel }}
            </Button>
          </template>
        </DropMenu>
        <TextField
          v-model="term"
          autofocus
          hide-details
          autocomplete="off"
          placeholder="Search by code or title"
          aria-label="Search tickets to link"
          role="combobox"
          aria-expanded="true"
          aria-controls="link-results"
          aria-autocomplete="list"
          :aria-activedescendant="matches.length ? `link-option-${selected}` : undefined"
          @keydown="onKeydown"
          @cancel="cancel"
        />
        <Button size="x-small" @click="cancel">Cancel</Button>
        <div id="link-results" class="dk-link-results" role="listbox" aria-label="Tickets">
          <div
            v-for="(t, i) in matches"
            :id="`link-option-${i}`"
            :key="t.code"
            class="dk-lr"
            role="option"
            :aria-selected="i === selected"
            @mousemove="select(i)"
            @click="choose(t.code)"
          >
            <TypeGlyph :type="t.type" />
            <span class="code">{{ t.code }}</span>
            <span class="t">{{ t.title }}</span>
            <ColumnStatus class="col" :column="t.column" />
          </div>
          <p v-if="!matches.length" class="dk-link-no-match" role="presentation">
            <IconSearch class="ticket-links-empty-icon" /> No ticket matches.
          </p>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dk-links {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dk-links-kind {
  margin: 0 0 4px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
.dk-link-row {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0 -8px;
  border-radius: var(--radius-control);
}
.dk-link-row:hover {
  background: var(--hover);
}
.dk-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  flex: 1;
  border-radius: var(--radius-control);
  color: var(--text);
  text-decoration: none;
  font-size: var(--fs-md);
  min-width: 0;
}
.dk-unlink {
  flex-shrink: 0;
  margin-right: var(--space-2);
  color: var(--text-dim);
}
.dk-link-panel {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.dk-link-panel .dk-kind {
  width: auto;
  padding: 5px 8px;
  font-size: var(--fs-md);
}
.dk-link-results {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  padding: 3px;
}
.dk-lr {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: var(--radius-control);
  font-size: var(--fs-md);
  cursor: pointer;
  min-width: 0;
}
.dk-lr[aria-selected='true'] {
  background: var(--accent-soft);
}
.dk-lr .code {
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.dk-lr .t {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-lr .col {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  flex-shrink: 0;
}
.ticket-links-empty-icon {
  font-size: 18px;
}
.dk-link-no-match {
  margin: 0;
  padding: 8px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}
@media (max-width: 760px) {
  .dk-link-panel {
    grid-template-columns: 1fr auto;
  }
  .dk-link-panel .dk-kind {
    grid-column: 1 / -1;
    width: 100%;
  }
  .dk-unlink {
    min-width: 28px;
    min-height: 28px;
  }
}
.dk-link .code {
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.dk-link .t {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-link .col {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  flex-shrink: 0;
}
</style>
