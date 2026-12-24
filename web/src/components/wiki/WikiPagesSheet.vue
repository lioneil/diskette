<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Scrim from '@/components/containers/Scrim.vue';
import SheetGrabber from '@/components/containers/SheetGrabber.vue';
import CloseButton from '@/components/controls/CloseButton.vue';
import DrawerPanel from '@/components/shells/DrawerPanel.vue';
import WikiRail from '@/components/wiki/WikiRail.vue';
import { useWikiPagesSheet } from '@/composables/useWikiPagesSheet.js';

/**
 * The wiki's rail in a bottom sheet, for a phone. Tab stays inside it while it is open, and Escape, the scrim and its
 * close button close it.
 */

/**
 * `pick` is sent when a page was picked in the sheet, after the sheet asks to close without taking focus.
 *
 * @type {{(e: 'pick'): void}}
 */
const emit = defineEmits(['pick']);

const { noHandles, sheetOpen, onKeydown, onClose, pick } = useWikiPagesSheet(() => emit('pick'));
</script>

<template>
  <Teleport defer to="#overlays">
    <FadeTransition>
      <Scrim v-if="sheetOpen" @close="onClose" />
    </FadeTransition>
    <FadeTransition>
      <DrawerPanel
        v-if="sheetOpen"
        ref="panel"
        :handles="false"
        :panel="noHandles"
        aria-label="Pages"
        aria-modal="true"
        border="t"
        class="wiki-pages-sheet"
        handle-aria-label="Resize the Pages sheet"
        role="dialog"
        tag="aside"
        @keydown="onKeydown"
      >
        <SheetGrabber />
        <Flex align="center" class="wiki-pages-sheet-header" gap="small" justify="space-between">
          <h2 class="wiki-pages-sheet-title">Pages</h2>
          <CloseButton aria-label="Close Pages" data-wiki-pages-close @click="onClose" />
        </Flex>
        <Block class="wiki-pages-sheet-body">
          <WikiRail class="wiki-pages-sheet-rail" @pick="pick" />
        </Block>
      </DrawerPanel>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.wiki-pages-sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  width: auto;
  height: 80dvh;
  z-index: var(--z-sheet);
  border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
  box-shadow: var(--shadow-sheet);
}

.wiki-pages-sheet.fade-transition-entering {
  animation: sheet-in var(--dur) var(--ease-out);
}

.wiki-pages-sheet.fade-transition-leaving {
  animation: sheet-out 140ms var(--ease) forwards;
}

.wiki-pages-sheet-header {
  flex-shrink: 0;
  min-height: 46px;
  padding: 0 10px 0 18px;
  border-bottom: 1px solid var(--border);
}

.wiki-pages-sheet-title {
  margin: 0;
  font-size: var(--fs-title-sm);
}

.wiki-pages-sheet-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

/* The sheet is the rail's surface and scrolls it, so the rail gives up its width, its edge and its own scroll */
.wiki-pages-sheet .wiki-pages-sheet-rail {
  width: auto;
  overflow: visible;
  padding: var(--space-3) 10px var(--space-6);
  border: 0;
}
</style>
