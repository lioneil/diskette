<script setup>
import { useTemplateRef } from 'vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import OutlineRail from '@/components/document/OutlineRail.vue';
import WikiBacklinks from '@/components/wiki/WikiBacklinks.vue';
import WikiFooter from '@/components/wiki/WikiFooter.vue';
import WikiPageArticle from '@/components/wiki/WikiPageArticle.vue';
import WikiPageEditor from '@/components/wiki/WikiPageEditor.vue';
import WikiPageMessage from '@/components/wiki/WikiPageMessage.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useWikiEdit } from '@/composables/useWikiEdit.js';
import { useWikiEditing } from '@/composables/useWikiEditing.js';
import { useWikiPage } from '@/composables/useWikiPage.js';
import { useWikiPageFocus } from '@/composables/useWikiPageFocus.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiRename } from '@/composables/useWikiRename.js';
import { useWikiScroll } from '@/composables/useWikiScroll.js';
import { useWikiTitle } from '@/composables/useWikiTitle.js';

/**
 * The page the address opens, in its own scrolling column, with its outline at the right edge and the wiki's footer
 * under it, or what there is to show in its place. While a page, the sidebar or the footer is edited, the editor takes
 * the text's place and the outline goes.
 */

// A retry is an action on the page, so the page it brings takes the focus.
const { view, movedTo, page, isWorking, retry, backHome, createPage } = useWikiPage(() => focusHeading());
const { routeFor } = useWikiPages();
const { isOpen: isRenaming } = useWikiRename();
// The editor or the Rename page dialog covers the page and keeps the focus, so a page that loads under it takes none.
const { focusHeading, focusTicketLink } = useWikiPageFocus(page, view, () => edit.isEditing.value || isRenaming.value);
/** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
const scrollerBlock = useTemplateRef('scroller');
const scroller = useComponentElement(scrollerBlock);
/** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
const columnBlock = useTemplateRef('column');
const column = useComponentElement(columnBlock);
const { target } = useWikiEditing();
const edit = useWikiEdit({ scroller, focusHeading, focusTicketLink });
useWikiScroll(
  scroller,
  column,
  () => page.value?.path ?? '',
  () => (view.value === 'deleted' || view.value === 'moved') && !edit.isEditing.value,
);
useWikiTitle(page);

defineExpose({ focusHeading: edit.focusPage, focusTicketLink: edit.focusLink });
</script>

<template>
  <Flex ref="root" class="wiki-page" data-component="WikiPage" direction="column" gap="none">
    <OutlineRail v-if="!edit.isEditing.value" :scroller="scroller" class="wiki-page-outline" />
    <Block ref="scroller" class="wiki-page-scroller">
      <WikiPageMessage
        v-if="view !== 'page' && !edit.isEditing.value"
        :is-working="isWorking"
        :moved-route="movedTo ? routeFor(movedTo) : ''"
        :moved-to="movedTo"
        :view="view"
        @create="createPage"
        @home="backHome"
        @retry="retry"
      />
      <!-- The footer stays mounted under other views, so it is already there when a page is scrolled back to. -->
      <Block v-show="view === 'page' || edit.isEditing.value" ref="column" class="wiki-page-column">
        <WikiPageEditor v-if="edit.isEditing.value" :key="target" />
        <WikiPageArticle v-else-if="page" :key="page.path" :page="page" />
        <WikiBacklinks
          v-if="view === 'page' && !edit.isEditing.value && page && page.path !== 'sidebar' && page.path !== 'footer'"
          :key="page.path"
          :page="page.path"
        />
        <WikiFooter />
      </Block>
    </Block>
  </Flex>
</template>

<style scoped>
.wiki-page {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

/* The rail's own rules put it in the drawer's left gutter */
.wiki-page .wiki-page-outline {
  top: var(--space-4);
  right: 14px;
  left: auto;
}

.wiki-page-scroller {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  /* A live edit repaints the whole text, and the line under its heading goes back in a moment later. Scroll anchoring
     would answer that line by moving the page, so the scroll position is left as it was. */
  overflow-anchor: none;
}

/* Typing in the Markdown source scrolls the cursor clear of the editor's pinned toolbar and buttons */
.wiki-page-scroller:has([data-component='WikiPageEditor'] textarea:focus) {
  scroll-padding: 48px 0 60px;
}

.wiki-page-column {
  max-width: 804px;
  margin: 0 auto;
  padding: 30px var(--space-10) 56px;
  box-sizing: border-box;
}

@media (max-width: 760px) {
  .wiki-page-column {
    padding: 18px 18px var(--space-10);
  }
}
</style>
