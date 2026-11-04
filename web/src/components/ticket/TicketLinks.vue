<script setup>
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/controls/DropMenu.vue';
import TextField from '@/components/controls/TextField.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import SectionEmpty from './SectionEmpty.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useLinkPicker } from '@/composables/useLinkPicker.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketLinks } from '@/composables/useTicketLinks.js';

// The tickets this one is linked to, grouped by how they are linked. The type and column come from
// the board's list when that ticket is on it. Where the board may write, each link has a remove button and the
// heading's Add button opens a form to add one. The component renders the Links heading and the list.
const props = defineProps({
  links: { type: /** @type {import('vue').PropType<import('@/api/tickets.js').Link[]>} */ (Array), required: true },
  code: { type: String, required: true },
  writes: {
    type: /** @type {import('vue').PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>} */ (
      Object
    ),
    default: null,
  },
});

const { canWrite } = useMeta();
const { columnDot, columnTitle } = useBoard();
const { groups, unlink } = useTicketLinks(
  () => props.links,
  () => props.code,
  props.writes,
);
const {
  kinds,
  kindLabel,
  setKind,
  term,
  items,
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
  () => props.links,
);
</script>

<template>
  <h5>
    Links <em>{{ links.length }}</em>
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
  </h5>
  <div class="dk-links">
    <SectionEmpty v-if="!groups.length">No links yet.</SectionEmpty>
    <div v-for="g in groups" :key="g.kind">
      <p class="dk-links-kind">{{ g.label }}</p>
      <div v-for="l in g.items" :key="l.code" class="dk-link-row">
        <router-link :to="`/board/${l.code}`" class="dk-link">
          <TypeGlyph v-if="l.type" :type="l.type" />
          <span class="code">{{ l.code }}</span>
          <span class="t">{{ l.title }}</span>
          <span v-if="l.column" class="col">
            <span class="status-dot" :style="{ '--dot': columnDot(l.column) }" aria-hidden="true"></span
            >{{ columnTitle(l.column) }}
          </span>
        </router-link>
        <Button
          v-if="canWrite && writes"
          icon
          size="x-small"
          class="dk-unlink"
          :aria-label="`Remove the link to ${l.code}`"
          @click="unlink($event, g.kind, l.code)"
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
          autocomplete="off"
          placeholder="Search by code or title"
          aria-label="Search tickets to link"
          role="combobox"
          aria-expanded="true"
          aria-controls="link-results"
          aria-autocomplete="list"
          :aria-activedescendant="items.length ? `link-option-${selected}` : undefined"
          @keydown="onKeydown"
          @cancel="cancel"
        />
        <Button size="x-small" @click="cancel">Cancel</Button>
        <div id="link-results" class="dk-link-results" role="listbox" aria-label="Tickets">
          <div
            v-for="(t, i) in items"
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
            <span class="col">
              <span class="status-dot" :style="{ '--dot': columnDot(t.column) }" aria-hidden="true"></span
              >{{ columnTitle(t.column) }}
            </span>
          </div>
          <p v-if="!items.length" class="dk-link-no-match" role="presentation"><IconSearch /> No ticket matches.</p>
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
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  flex-shrink: 0;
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
  .dk-link-panel :deep(.input) {
    font-size: 16px;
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
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  flex-shrink: 0;
}
</style>
