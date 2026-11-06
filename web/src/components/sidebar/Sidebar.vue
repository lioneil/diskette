<script setup>
import { computed } from 'vue';
import Flex from '@/components/containers/Flex.vue';
import Avatar from '@/components/images/Avatar.vue';
import Button from '@/components/controls/Button.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import IllustrationBoard from '@/components/illustrations/IllustrationBoard.vue';
import IllustrationChat from '@/components/illustrations/IllustrationChat.vue';
import IllustrationPlanning from '@/components/illustrations/IllustrationPlanning.vue';
import IllustrationReports from '@/components/illustrations/IllustrationReports.vue';
import IllustrationWiki from '@/components/illustrations/IllustrationWiki.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

const { open: openSettings } = useSettingsModal();
const { closeSheet } = useSidebar();
const { columnDot, columnTitle } = useBoard();
const { columns, total, countOf, isolated, goTo } = useColumnNavigation();
const { meta } = useMeta();
const { view } = useCurrentView();

const later = [
  { name: 'Reports', glyph: IllustrationReports, hint: 'Comes with sprint planning' },
  { name: 'Wiki', glyph: IllustrationWiki, hint: 'Comes with the wiki' },
  { name: 'Chat', glyph: IllustrationChat, hint: 'Comes with AI chat' },
];

const me = computed(() => meta.value?.me);
</script>

<template>
  <aside id="side" class="sidebar dk-side" aria-label="Project">
    <div class="grabber" aria-hidden="true"></div>
    <Flex tag="nav" direction="column" gap="x-small" aria-label="Views">
      <router-link
        class="nav-row"
        to="/board"
        :aria-current="view === 'board' ? 'page' : undefined"
        @click="closeSheet()"
      >
        <IllustrationBoard class="sidebar-nav-art" /> Board
        <span class="dk-count">{{ total }}</span>
      </router-link>
      <router-link
        class="nav-row"
        to="/planning"
        :aria-current="view === 'planning' ? 'page' : undefined"
        @click="closeSheet()"
      >
        <IllustrationPlanning class="sidebar-nav-art" /> Planning
      </router-link>
    </Flex>
    <SectionLabel>Columns</SectionLabel>
    <Flex tag="nav" direction="column" gap="x-small" aria-label="Columns">
      <a
        v-for="c in columns"
        :key="c.name"
        :class="['nav-row', { active: isolated(c.name) }]"
        href="#"
        :aria-current="isolated(c.name) ? 'true' : undefined"
        :title="isolated(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
        @click.prevent="goTo(c.name)"
      >
        <StatusDot class="sidebar-status-dot" :color="columnDot(c.name)" />
        {{ columnTitle(c.name) }}
        <span class="dk-count">{{ countOf(c.name) }}</span>
      </a>
    </Flex>
    <SectionLabel>Coming Soon <sup>&trade;</sup></SectionLabel>
    <span v-for="l in later" :key="l.name" class="nav-row" aria-disabled="true" :title="l.hint">
      <component :is="l.glyph" class="sidebar-nav-art" /> {{ l.name }}
    </span>
    <div class="dk-side-foot">
      <Button
        variant="bare"
        class="dk-me"
        :aria-label="me ? `You are ${me.handle}. Open settings` : 'Open settings'"
        @click="openSettings()"
      >
        <Avatar v-if="me" size="large" :handle="me.handle" />
        <Avatar v-else size="large" nobody title="No identity set" />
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
.dk-side :deep(.section-label) {
  padding: 16px 10px 4px;
}
.dk-side .nav-row {
  padding: 7px 10px;
  flex-shrink: 0;
}
.sidebar-status-dot {
  margin: 0 4px;
}
/* Freehand duotone glyphs: the outline follows the row's text color, the second tone is the accent */
.sidebar-nav-art {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  margin: -2px 0;
  --illustration-tint: var(--accent);
}
.nav-row[aria-disabled='true'] .sidebar-nav-art {
  --illustration-tint: currentColor;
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
