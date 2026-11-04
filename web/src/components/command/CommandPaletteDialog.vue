<script setup>
import Button from '@/components/controls/Button.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconSquareTerminal from '@/components/icons/IconSquareTerminal.vue';
import Kbd from '@/components/controls/Kbd.vue';
import Modal from '@/components/controls/Modal.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useCommandPaletteQuery } from '@/composables/useCommandPaletteQuery.js';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useTicketSearch } from '@/composables/useTicketSearch.js';

// The palette's dialog, mounted each time the palette opens so every opening starts fresh. Empty, it lists
// the tickets opened lately; text searches tickets; a leading > switches to commands.
const { close } = useCommandPalette();
const { query, commandMode, term, choose } = useCommandPaletteQuery();
const { tickets, columnDot, columnTitle } = useBoard();

const { items, ticketItems, commandItems, group, searched, parts } = useTicketSearch(term, commandMode);
const { selected, select, runAt, onKeydown } = useListNavigation(items, choose, 'pal-o-', [term, commandMode]);
</script>

<template>
  <Modal
    label="Command palette"
    :sheet="false"
    backdrop-class="dk-palette"
    :dialog-class="['flush', 'palette']"
    @close="close"
  >
    <template #head>
      <SearchInput
        v-model="query"
        focus
        :shortcut="false"
        :placeholder="commandMode ? 'Type a command' : 'Search tickets by code or title'"
        label="Search tickets, or type > for commands"
        role="combobox"
        aria-expanded="true"
        aria-controls="pal-list"
        aria-autocomplete="list"
        :aria-activedescendant="items.length ? `pal-o-${selected}` : undefined"
        spellcheck="false"
        @keydown="onKeydown"
      >
        <template #prefix>
          <IconSearch />
          <span v-if="commandMode" class="dk-mode" role="img" aria-label="Commands" title="Commands"
            ><IconSquareTerminal
          /></span>
        </template>
      </SearchInput>
    </template>
    <div id="pal-list" class="palette-list" role="listbox" aria-label="Results">
      <div v-if="!commandMode && items.length" class="palette-group" role="presentation">{{ group }}</div>
      <template v-if="commandMode">
        <Button
          v-for="(c, i) in commandItems"
          :id="`pal-o-${i}`"
          :key="c.label"
          variant="bare"
          class="palette-row"
          role="option"
          tabindex="-1"
          :aria-selected="i === selected"
          @mousemove="select(i)"
          @click="runAt(i)"
        >
          <component :is="c.icon" />
          <span class="t"
            ><template v-for="(p, n) in parts(c.label, term)" :key="n"
              ><mark v-if="p.mark">{{ p.text }}</mark
              ><template v-else>{{ p.text }}</template></template
            ></span
          >
          <span class="meta"
            ><template v-for="k in c.kbd || []" :key="k"
              ><span v-if="k === 'then'" class="dk-then">then</span
              ><Kbd v-else :mod="k === 'mod'">{{ k }}</Kbd></template
            ></span
          >
        </Button>
        <div v-if="!commandItems.length" class="palette-empty">No command matches “{{ term }}”.</div>
      </template>
      <template v-else>
        <Button
          v-for="(t, i) in ticketItems"
          :id="`pal-o-${i}`"
          :key="t.code"
          variant="bare"
          class="palette-row"
          role="option"
          tabindex="-1"
          :aria-selected="i === selected"
          @mousemove="select(i)"
          @click="runAt(i)"
        >
          <TypeGlyph :type="t.type" />
          <span class="code"
            ><template v-for="(p, n) in parts(t.code, term)" :key="n"
              ><mark v-if="p.mark">{{ p.text }}</mark
              ><template v-else>{{ p.text }}</template></template
            ></span
          >
          <span class="t"
            ><template v-for="(p, n) in parts(t.title, term)" :key="n"
              ><mark v-if="p.mark">{{ p.text }}</mark
              ><template v-else>{{ p.text }}</template></template
            ></span
          >
          <span class="meta">
            <span class="status-dot" :style="{ '--dot': columnDot(t.column) }" aria-hidden="true"></span
            >{{ columnTitle(t.column) }}
          </span>
        </Button>
        <div v-if="searched && !ticketItems.length" class="palette-empty">
          No ticket matches “{{ term }}”. Try a code like {{ tickets[0]?.code || 'ABC-0001' }}.
        </div>
        <div v-if="!term" class="palette-empty dk-palette-hint">Type &gt; to run a command</div>
      </template>
    </div>
    <template #foot>
      <div class="hint-bar">
        <span><Kbd>↑</Kbd><Kbd>↓</Kbd> Move</span>
        <span><Kbd>Enter</Kbd> {{ commandMode ? 'Run' : 'Open' }}</span>
        <span><Kbd>&gt;</Kbd> Commands</span>
        <span><Kbd>Esc</Kbd> Close</span>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
/* ---------- Command palette, opened over the command center ---------- */
.backdrop.dk-palette {
  align-items: flex-start;
  padding: 7px 12px 12px;
  background: rgba(0, 0, 0, 0.14);
}
.dk-palette :deep(.dialog.palette) {
  max-width: 640px;
  animation: dk-pop-in var(--dur-fast) var(--ease-out);
  transform-origin: top center;
}
/* Stated again after the opening animation, which ties it in specificity and would otherwise win while the dialog leaves */
.backdrop.dk-leaving :deep(.dialog) {
  animation: dk-sink 130ms var(--ease) forwards;
}
.dk-palette :deep(.dialog-head .field-text input) {
  font-size: var(--fs-base);
}
.dk-palette .palette-row .code {
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.dk-palette .palette-row .t {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dk-palette .palette-row .meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.dk-palette .palette-row .meta .kbd {
  height: 20px;
  font-size: 11px;
}
.dk-palette .palette-row .meta .dk-then {
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
.dk-palette .palette-row mark {
  background: none;
  color: inherit;
  font-weight: 700;
}
.dk-palette .palette-row[aria-selected='true'] .code {
  color: var(--accent);
}
.dk-palette-hint {
  padding: 12px 10px;
}
.dk-mode {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 5px;
  background: var(--accent-soft);
  color: var(--accent);
  flex-shrink: 0;
}
.dk-mode .i {
  width: 16px;
  height: 16px;
}

@media (max-width: 760px) {
  .backdrop.dk-palette {
    padding: 6px 6px 12px;
  }
  .dk-palette :deep(.dialog-head .field-text input) {
    font-size: 16px;
  }
  .dk-palette .palette-row {
    padding: 11px 10px;
  }
  .dk-palette .palette-row .meta {
    display: none;
  }
  .dk-palette :deep(.dialog-foot) {
    display: none;
  }
}
</style>
