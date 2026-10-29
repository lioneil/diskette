<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import IconSearch from '@/components/icons/IconSearch.vue'
import IconSquareTerminal from '@/components/icons/IconSquareTerminal.vue'
import Kbd from '@/components/controls/Kbd.vue'
import Modal from '@/components/controls/Modal.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue'
import { listTickets } from '@/api/tickets.js'
import { useBoard } from '@/composables/useBoard.js'
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useCommands } from '@/composables/useCommands.js';
import { useRecent } from '@/composables/useRecent.js'
import { columnDot, columnTitle } from '@/lib/columns.js'
import { debounce } from '@/lib/live.js'

// The palette's dialog, mounted each time the palette opens so every opening starts fresh. Empty, it lists
// the tickets opened lately; text searches tickets; a leading > switches to commands.
const { query, close, openTicket } = useCommandPalette();
const { commands } = useCommands();
const { tickets } = useBoard()
const { recent } = useRecent()

const selected = ref(0)
const found = ref([])
const foundFor = ref(null)
const settled = ref(null)
let turn = 0

const commandMode = computed(() => query.value.startsWith('>'))
const term = computed(() => (commandMode.value ? query.value.slice(1) : query.value).trim())

const items = computed(() => {
  if (commandMode.value) {
    const t = term.value.toLowerCase()
    return commands.value.filter((c) => c.label.toLowerCase().includes(t))
  }
  if (term.value) {
    // The server's text search reads titles and bodies, so a code is matched here, on the board's tickets.
    const t = term.value.toLowerCase()
    const byCode = tickets.value.filter((x) => x.code.toLowerCase().includes(t))
    const codes = new Set(byCode.map((x) => x.code))
    // Results fetched for an earlier term are not shown while the next request is pending.
    const fetched = foundFor.value === term.value ? found.value : []
    return [...byCode, ...fetched.filter((x) => !codes.has(x.code))].slice(0, 30)
  }
  return recent.value.map((code) => tickets.value.find((t) => t.code === code)).filter(Boolean)
})

const group = computed(() => (term.value ? 'Tickets' : 'Recently opened'))
const searched = computed(() => !commandMode.value && term.value !== '' && settled.value === term.value)

async function search(text) {
  const mine = ++turn
  try {
    const result = await listTickets(text)
    if (mine !== turn || text !== term.value) return
    found.value = result.slice(0, 30)
  } catch {
    if (mine !== turn || text !== term.value) return
    found.value = []
  }
  foundFor.value = text
  settled.value = text
}
const later = debounce(search, 150)

watch(
  term,
  (t) => {
    if (!commandMode.value && t) later(t)
  },
  { immediate: true },
)
// A reload keeps the highlighted entry while it is still listed; the term and the mode (declared after, so it wins) reset it.
watch(items, (now, before) => {
  const was = before[selected.value]
  const at = was ? now.findIndex((x) => (x.code ?? x.label) === (was.code ?? was.label)) : -1
  selected.value = at < 0 ? 0 : at
})
watch([term, commandMode], () => {
  selected.value = 0
})

// Splits text around each occurrence of the search text, so the matches can be marked.
function parts(text, q) {
  if (!q) return [{ text }]
  const low = text.toLowerCase()
  const find = q.toLowerCase()
  const out = []
  let pos = 0
  for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, pos)) {
    if (at > pos) out.push({ text: text.slice(pos, at) })
    out.push({ text: text.slice(at, at + find.length), mark: true })
    pos = at + find.length
  }
  if (pos < text.length) out.push({ text: text.slice(pos) })
  return out
}

function move(by) {
  if (!items.value.length) return
  selected.value = (selected.value + by + items.value.length) % items.value.length
  nextTick(() => document.getElementById(`pal-o-${selected.value}`)?.scrollIntoView({ block: 'nearest' }))
}

function run(i) {
  const item = items.value[i]
  if (!item) return
  if (commandMode.value) item.run()
  else openTicket(item.code)
}

function onInputKey(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    move(1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    move(-1)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    run(selected.value)
  }
}
</script>

<template>
  <Modal label="Command palette" backdrop-class="dk-palette" :dialog-class="['flush', 'palette']" @close="close">
    <template #head>
        <span class="field-text">
          <IconSearch />
          <span v-if="commandMode" class="dk-mode" role="img" aria-label="Commands" title="Commands"><IconSquareTerminal /></span>
          <input
            v-model="query"
            v-autofocus
            :placeholder="commandMode ? 'Type a command' : 'Search tickets by code or title'"
            aria-label="Search tickets, or type > for commands"
            role="combobox"
            aria-expanded="true"
            aria-controls="pal-list"
            aria-autocomplete="list"
            :aria-activedescendant="items.length ? `pal-o-${selected}` : undefined"
            autocomplete="off"
            spellcheck="false"
            @keydown="onInputKey"
          />
        </span>
    </template>
      <div id="pal-list" class="palette-list" role="listbox" aria-label="Results">
        <div v-if="!commandMode && items.length" class="palette-group" role="presentation">{{ group }}</div>
        <template v-if="commandMode">
          <button
            v-for="(c, i) in items"
            :id="`pal-o-${i}`"
            :key="c.label"
            class="palette-row"
            type="button"
            role="option"
            tabindex="-1"
            :aria-selected="i === selected"
            @mousemove="selected = i"
            @click="run(i)"
          >
            <component :is="c.icon" />
            <span class="t"><template v-for="(p, n) in parts(c.label, term)" :key="n"><mark v-if="p.mark">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
            <span class="meta"><Kbd v-for="k in c.kbd || []" :key="k" :mod="k === 'mod'">{{ k }}</Kbd></span>
          </button>
          <div v-if="!items.length" class="palette-empty">No command matches “{{ term }}”.</div>
        </template>
        <template v-else>
          <button
            v-for="(t, i) in items"
            :id="`pal-o-${i}`"
            :key="t.code"
            class="palette-row"
            type="button"
            role="option"
            tabindex="-1"
            :aria-selected="i === selected"
            @mousemove="selected = i"
            @click="run(i)"
          >
            <TypeGlyph :type="t.type" />
            <span class="code"><template v-for="(p, n) in parts(t.code, term)" :key="n"><mark v-if="p.mark">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
            <span class="t"><template v-for="(p, n) in parts(t.title, term)" :key="n"><mark v-if="p.mark">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></span>
            <span class="meta">
              <span class="status-dot" :style="{ '--dot': columnDot(t.column) }" aria-hidden="true"></span>{{ columnTitle(t.column) }}
            </span>
          </button>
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
