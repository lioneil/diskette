<script setup>
import { computed } from 'vue';
import Avatar from '@/components/controls/Avatar.vue';
import Button from '@/components/controls/Button.vue';
import IconFreehandBoard from '@/components/icons/IconFreehandBoard.vue';
import IconFreehandChat from '@/components/icons/IconFreehandChat.vue';
import IconFreehandReports from '@/components/icons/IconFreehandReports.vue';
import IconFreehandSprints from '@/components/icons/IconFreehandSprints.vue';
import IconFreehandWiki from '@/components/icons/IconFreehandWiki.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

const { open: openSettings } = useSettingsModal();
const { closeSheet } = useSidebar();
const { columnDot, columnTitle } = useBoard();
const { columns, total, countOf, isolated, goTo } = useColumnNavigation();
const { meta } = useMeta();

const later = [
  { name: 'Sprints', glyph: IconFreehandSprints, hint: 'Comes with sprint planning' },
  { name: 'Reports', glyph: IconFreehandReports, hint: 'Comes with sprint planning' },
  { name: 'Wiki', glyph: IconFreehandWiki, hint: 'Comes with the wiki' },
  { name: 'Chat', glyph: IconFreehandChat, hint: 'Comes with AI chat' },
];

const me = computed(() => meta.value?.me);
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
        v-for="c in columns"
        :key="c.name"
        :class="['nav-row', { active: isolated(c.name) }]"
        href="#"
        :aria-current="isolated(c.name) ? 'true' : undefined"
        :title="isolated(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
        @click.prevent="goTo(c.name)"
      >
        <span class="status-dot" :style="{ '--dot': columnDot(c.name) }" aria-hidden="true"></span>
        {{ columnTitle(c.name) }}
        <span class="dk-count">{{ countOf(c.name) }}</span>
      </a>
    </nav>
    <p class="section-label">Later</p>
    <span v-for="l in later" :key="l.name" class="nav-row" aria-disabled="true" :title="l.hint">
      <component :is="l.glyph" /> {{ l.name }}
    </span>
    <div class="dk-side-foot">
      <Button
        variant="bare"
        class="dk-me"
        :aria-label="me ? `You are ${me.handle}. Open settings` : 'Open settings'"
        @click="openSettings()"
      >
        <Avatar v-if="me" class="lg" :handle="me.handle" />
        <span v-else class="avatar lg more dk-nobody"><IconUser /></span>
        <span class="txt">
          <template v-if="me"
            ><b>{{ me.handle }}</b
            ><span>{{ me.name }}</span></template
          >
          <template v-else><b>No identity set</b><span>diskette whoami</span></template>
        </span>
      </Button>
    </div>
  </aside>
</template>

<style scoped>
.dk-side.sidebar {
  width: 232px;
  padding: 14px 8px 10px;
  gap: 2px;
  overflow-y: auto;
}
.dk-side .grabber {
  display: none;
}
.dk-side .section-label {
  padding: 16px 10px 4px;
}
.dk-side .nav-row {
  padding: 7px 10px;
  flex-shrink: 0;
}
.dk-side .nav-row .status-dot {
  margin: 0 4px;
}
/* Freehand duotone glyphs: the outline follows the row's text color, the second tone is the accent */
.dk-fi {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  margin: -2px 0;
}
.dk-fi :deep(.ink) {
  fill: currentColor;
}
.dk-fi :deep(.tint) {
  fill: var(--accent);
}
.nav-row[aria-disabled='true'] .dk-fi :deep(.tint) {
  fill: currentColor;
}
.dk-count {
  margin-left: auto;
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
}
.nav-row[aria-current='page'] .dk-count {
  color: var(--accent);
}
.nav-row[aria-disabled='true'] {
  opacity: 0.55;
  cursor: default;
}
.nav-row[aria-disabled='true']:hover {
  background: none;
  color: var(--text-dim);
}
.dk-side-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
.dk-me {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dk-me:hover {
  background: var(--hover);
}
.dk-me .txt {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}
.dk-me .txt b {
  font-size: var(--fs-md);
  font-weight: 600;
}
.dk-me .txt span {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Avatars sit in flex rows that would otherwise left-align their initials */
.dk-me .avatar {
  justify-content: center;
  align-items: center;
  line-height: 1;
  text-align: center;
}
.avatar.dk-nobody .i {
  width: 13px;
  height: 13px;
}
.avatar.lg.dk-nobody .i {
  width: 17px;
  height: 17px;
}

.dk-side.dk-entering {
  animation: dk-side-in var(--dur) var(--ease-out);
}
.dk-side.dk-leaving {
  animation: dk-side-out 140ms var(--ease) forwards;
}
@keyframes dk-side-in {
  from {
    margin-left: -232px;
  }
}
@keyframes dk-side-out {
  to {
    margin-left: -232px;
  }
}

@media (max-width: 760px) {
  /* On a phone the sidebar is a bottom sheet, like the ticket panel */
  .dk-side.sidebar {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: var(--z-sheet);
    width: auto;
    max-height: 80dvh;
    padding: 0 8px calc(10px + env(safe-area-inset-bottom));
    border-right: 0;
    border-top: 1px solid var(--border);
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
  }
  .dk-side .grabber {
    display: block;
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--border-strong);
    margin: 8px auto 6px;
    flex-shrink: 0;
  }
  .dk-side.dk-entering {
    animation-name: dk-sheet-in;
  }
  .dk-side.dk-leaving {
    animation-name: dk-sheet-out;
  }
}
</style>
