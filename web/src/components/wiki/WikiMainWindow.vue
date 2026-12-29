<script setup>
import { useTemplateRef } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Flex from '@/components/containers/Flex.vue';
import Scrim from '@/components/containers/Scrim.vue';
import PageHeader from '@/components/shells/PageHeader.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import WikiNewPageButton from '@/components/wiki/WikiNewPageButton.vue';
import WikiNewPageModal from '@/components/wiki/WikiNewPageModal.vue';
import WikiPage from '@/components/wiki/WikiPage.vue';
import WikiPageMenu from '@/components/wiki/WikiPageMenu.vue';
import WikiPagesButton from '@/components/wiki/WikiPagesButton.vue';
import WikiPagesSheet from '@/components/wiki/WikiPagesSheet.vue';
import WikiRail from '@/components/wiki/WikiRail.vue';
import { useTicketRoute } from '@/composables/useTicketRoute.js';
import { useWikiDrawerFocus } from '@/composables/useWikiDrawerFocus.js';
import { useWikiMainWindow } from '@/composables/useWikiMainWindow.js';
import { useWikiShortcuts } from '@/composables/useWikiShortcuts.js';

/**
 * The Wiki page: a header over the rail and the page. On a phone the rail is a sheet, opened by a Pages button in the
 * header. A wiki with no pages has neither. The ticket drawer opens over the page, and closing it returns focus to the
 * ticket's link.
 */

const { isPhone, sheetOpen, hasPages } = useWikiMainWindow();
const { code, close } = useTicketRoute();
/** @type {import('vue').Ref<{ focusHeading: () => void, focusTicketLink: (code: string) => void } | null>} */
const page = useTemplateRef('page');
useWikiDrawerFocus(page);
useWikiShortcuts();
</script>

<template>
  <Flex :inert="sheetOpen" class="wiki-main-window" direction="column" gap="none">
    <PageHeader title="Wiki">
      <WikiPagesButton v-if="isPhone && hasPages" class="wiki-main-window-pages" />
      <WikiNewPageButton class="wiki-main-window-new" />
    </PageHeader>
    <Flex class="wiki-main-window-body" gap="none">
      <WikiRail v-if="!isPhone && hasPages" @escape="page?.focusHeading()" />
      <WikiPage ref="page" />
    </Flex>
  </Flex>

  <WikiPageMenu />
  <WikiNewPageModal />
  <WikiPagesSheet v-if="isPhone && hasPages" @pick="page?.focusHeading()" />

  <Teleport defer to="#overlays">
    <Scrim v-if="code" clear @close="close" />
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.wiki-main-window {
  flex: 1;
  min-height: 0;
}

.wiki-main-window-pages,
.wiki-main-window-new {
  margin-left: auto;
}

.wiki-main-window-pages ~ .wiki-main-window-new {
  margin-left: 0;
}

.wiki-main-window-body {
  flex: 1;
  min-height: 0;
  background: var(--surface);
}
</style>
