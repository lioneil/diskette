<script setup>
import { computed } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
import AvatarLabel from '@/components/images/AvatarLabel.vue';
import Button from '@/components/controls/Button.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import IllustrationBoard from '@/components/illustrations/IllustrationBoard.vue';
import IllustrationChat from '@/components/illustrations/IllustrationChat.vue';
import IllustrationPlanning from '@/components/illustrations/IllustrationPlanning.vue';
import IllustrationReports from '@/components/illustrations/IllustrationReports.vue';
import IllustrationWiki from '@/components/illustrations/IllustrationWiki.vue';
import StatusDot from '@/components/feedback/StatusDot.vue';
import NavRow from '@/components/sidebar/NavRow.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';

const { open: openSettings } = useSettingsModal();
const { isPhone, closeSheet } = useSidebar();
const { columnDot, columnTitle } = useBoard();
const { columns, total, countOf, isolated, isOpeningAll, goTo } = useColumnNavigation();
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
  <Sheet id="side" tag="aside" aria-label="Project" bg-color="sidebar" :border="isPhone ? 't' : 'e'" class="sidebar">
    <Flex direction="column" gap="x-small" class="sidebar-content">
      <SheetGrabber v-if="isPhone" />
      <Flex tag="nav" direction="column" gap="x-small" aria-label="Views">
        <NavRow to="/board" :active="view === 'board'" :count="total" @click="closeSheet()">
          <template #icon><IllustrationBoard class="sidebar-nav-art" /></template>
          Board
        </NavRow>
        <NavRow to="/planning" :active="view === 'planning'" @click="closeSheet()">
          <template #icon><IllustrationPlanning class="sidebar-nav-art" /></template>
          Planning
        </NavRow>
      </Flex>
      <SectionLabel class="sidebar-section-label">Columns</SectionLabel>
      <Flex tag="nav" direction="column" gap="x-small" aria-label="Columns">
        <NavRow
          v-for="c in columns"
          :key="c.name"
          href="#"
          :active="isolated(c.name)"
          :count="countOf(c.name)"
          :title="isOpeningAll(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
          @click.prevent="goTo(c.name)"
        >
          <template #icon><StatusDot class="sidebar-status-dot" :bg-color="columnDot(c.name)" /></template>
          {{ columnTitle(c.name) }}
        </NavRow>
      </Flex>
      <SectionLabel class="sidebar-section-label">Coming Soon™</SectionLabel>
      <Flex direction="column" gap="x-small">
        <NavRow v-for="l in later" :key="l.name" disabled :title="l.hint">
          <template #icon><component :is="l.glyph" class="sidebar-nav-art sidebar-nav-art-muted" /></template>
          {{ l.name }}
        </NavRow>
      </Flex>
      <Block class="sidebar-footer">
        <Button
          unstyled
          class="sidebar-user"
          :aria-label="me ? `You are ${me.handle}. Open settings` : 'Open settings'"
          @click="openSettings()"
        >
          <AvatarLabel
            size="large"
            :handle="me?.handle ?? ''"
            :name="me ? me.name : 'diskette whoami'"
            empty-label="No identity set"
          />
        </Button>
      </Block>
    </Flex>
  </Sheet>
</template>

<style scoped>
.sidebar {
  flex-shrink: 0;
  width: 232px;
  padding: 14px 8px 10px;
  overflow-y: auto;
}

.sidebar-content {
  min-height: 100%;
}

.sidebar-section-label {
  padding: 16px 10px 4px;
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

.sidebar-nav-art-muted {
  --illustration-tint: currentColor;
}

.sidebar-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

.sidebar-user {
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

.sidebar-user:hover {
  background: var(--hover);
}

.sidebar.fade-transition-entering {
  animation: sidebar-enter var(--dur) var(--ease-out);
}

.sidebar.fade-transition-leaving {
  animation: sidebar-leave 140ms var(--ease) forwards;
}

@keyframes sidebar-enter {
  from {
    margin-left: -232px;
  }
}

@keyframes sidebar-leave {
  to {
    margin-left: -232px;
  }
}

@media (max-width: 760px) {
  /* On a phone the sidebar is a bottom sheet, like the ticket panel */
  .sidebar {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: var(--z-sheet);
    width: auto;
    max-height: 80dvh;
    padding: 0 8px calc(10px + env(safe-area-inset-bottom));
  }

  .sidebar.sidebar {
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18);
  }

  .sidebar.fade-transition-entering {
    animation-name: sheet-in;
  }

  .sidebar.fade-transition-leaving {
    animation-name: sheet-out;
  }
}
</style>
