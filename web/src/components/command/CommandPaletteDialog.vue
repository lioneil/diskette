<script setup>
import { computed } from 'vue'
import Button from '@/components/controls/Button.vue'
import IconSearch from '@/components/icons/IconSearch.vue'
import IconSquareTerminal from '@/components/icons/IconSquareTerminal.vue'
import Kbd from '@/components/controls/Kbd.vue'
import Modal from '@/components/controls/Modal.vue';
import SearchInput from '@/components/controls/SearchInput.vue'
import TypeGlyph from '@/components/ticket/TypeGlyph.vue'
import { useBoard } from '@/composables/useBoard.js'
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useListNavigation } from '@/composables/useListNavigation.js'
import { useTicketSearch } from '@/composables/useTicketSearch.js'

// The palette's dialog, mounted each time the palette opens so every opening starts fresh. Empty, it lists
// the tickets opened lately; text searches tickets; a leading > switches to commands.
const { query, close, openTicket } = useCommandPalette();
const { tickets, columnDot, columnTitle } = useBoard()

const commandMode = computed(() => query.value.startsWith('>'))
const term = computed(() => (commandMode.value ? query.value.slice(1) : query.value).trim())

const { items, group, searched, parts } = useTicketSearch(term, commandMode)
const { selected, select, runAt, onKeydown } = useListNavigation(
  items,
  (item) => (commandMode.value ? item.run() : openTicket(item.code)),
  'pal-o-',
  [term, commandMode],
)
</script>

<template>
  <Modal label="Command palette" backdrop-class="dk-palette" :dialog-class="['flush', 'palette']" @close="close">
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
          <span v-if="commandMode" class="dk-mode" role="img" aria-label="Commands" title="Commands"><IconSquareTerminal /></span>
        </template>
      </SearchInput>
    </template>
      <div id="pal-list" class="palette-list" role="listbox" aria-label="Results">
        <div v-if="!commandMode && items.length" class="palette-group" role="presentation">{{ group }}</div>
        <template v-if="commandMode">
          <Button
            v-for="(c, i) in items"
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
            <span class="t"><template v-for="(p, n) in parts(c.label, term)" :key="n"><mark v-if="p.mark">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
            <span class="meta"><Kbd v-for="k in c.kbd || []" :key="k" :mod="k === 'mod'">{{ k }}</Kbd></span>
          </Button>
          <div v-if="!items.length" class="palette-empty">No command matches “{{ term }}”.</div>
        </template>
        <template v-else>
          <Button
            v-for="(t, i) in items"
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
            <span class="code"><template v-for="(p, n) in parts(t.code, term)" :key="n"><mark v-if="p.mark">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
            <span class="t"><template v-for="(p, n) in parts(t.title, term)" :key="n"><mark v-if="p.mark">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
            <span class="meta">
              <span class="status-dot" :style="{ '--dot': columnDot(t.column) }" aria-hidden="true"></span>{{ columnTitle(t.column) }}
            </span>
          </Button>
          <div v-if="searched && !items.length" class="palette-empty">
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
