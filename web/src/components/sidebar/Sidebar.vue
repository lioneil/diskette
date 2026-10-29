<script setup>
import { computed, nextTick } from 'vue'
import Avatar from '@/components/controls/Avatar.vue'
import IconFreehandBoard from '@/components/icons/IconFreehandBoard.vue'
import IconFreehandChat from '@/components/icons/IconFreehandChat.vue'
import IconFreehandReports from '@/components/icons/IconFreehandReports.vue'
import IconFreehandSprints from '@/components/icons/IconFreehandSprints.vue'
import IconFreehandWiki from '@/components/icons/IconFreehandWiki.vue'
import IconUser from '@/components/icons/IconUser.vue'
import { useBoard } from '@/composables/useBoard.js'
import { useMeta } from '@/composables/useMeta.js'
import { useBoardView } from '@/composables/useBoardView.js'
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { columnDot, columnTitle } from '@/lib/columns.js'

const { open: openSettings } = useSettingsModal();
const { closeSheet } = useSidebar();
const { columns, tickets } = useBoard()
const { meta } = useMeta()
const { isolated, isolateColumn } = useBoardView()

const later = [
  { name: 'Sprints', glyph: IconFreehandSprints, hint: 'Comes with sprint planning' },
  { name: 'Reports', glyph: IconFreehandReports, hint: 'Comes with sprint planning' },
  { name: 'Wiki', glyph: IconFreehandWiki, hint: 'Comes with the wiki' },
  { name: 'Chat', glyph: IconFreehandChat, hint: 'Comes with AI chat' },
]

const shown = computed(() => columns.value.filter((c) => !c.hidden))
const count = (name) => tickets.value.filter((t) => t.column === name).length
const total = computed(() => shown.value.reduce((n, c) => n + count(c.name), 0))
const me = computed(() => meta.value?.me)

// Collapses every other lane so the column stands alone, or opens them all again when it already
// does, and brings the column to the left edge of the board.
async function goTo(name) {
  isolateColumn(name)
  await nextTick()
  document.getElementById(`col-${name}`)?.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' })
  closeSheet();
}
</script>

<template>
  <aside id="side" class="sidebar dk-side" aria-label="Project">
    <div class="grabber" aria-hidden="true"></div>
    <nav aria-label="Views">
      <router-link class="nav-row" to="/board" aria-current="page" @click="closeSheet()">
        <IconFreehandBoard /> Board
        <span class="dk-count">{{ total }}</span>
      </router-link>
    </nav>
    <p class="section-label">Columns</p>
    <nav aria-label="Columns">
      <a
        v-for="c in shown"
        :key="c.name"
        :class="['nav-row', { active: isolated(c.name) }]"
        href="#"
        :aria-current="isolated(c.name) ? 'true' : undefined"
        :title="isolated(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
        @click.prevent="goTo(c.name)"
      >
        <span class="status-dot" :style="{ '--dot': columnDot(c.name) }" aria-hidden="true"></span>
        {{ columnTitle(c.name) }}
        <span class="dk-count">{{ count(c.name) }}</span>
      </a>
    </nav>
    <p class="section-label">Later</p>
    <span v-for="l in later" :key="l.name" class="nav-row" aria-disabled="true" :title="l.hint">
      <component :is="l.glyph" /> {{ l.name }}
    </span>
    <div class="dk-side-foot">
      <button
        class="dk-me"
        type="button"
        :aria-label="me ? `You are ${me.handle}. Open settings` : 'Open settings'"
        @click="openSettings()"
      >
        <Avatar v-if="me" class="lg" :handle="me.handle" />
        <span v-else class="avatar lg more dk-nobody"><IconUser /></span>
        <span class="txt">
          <template v-if="me"><b>{{ me.handle }}</b><span>{{ me.name }}</span></template>
          <template v-else><b>No identity set</b><span>diskette whoami</span></template>
        </span>
      </button>
    </div>
  </aside>
</template>
