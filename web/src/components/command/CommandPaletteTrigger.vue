<script setup>
import IconSearch from '@/components/icons/IconSearch.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Kbd from '@/components/display/Kbd.vue';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { usePlatform } from '@/composables/usePlatform.js';

const { isMac } = usePlatform();
const { open } = useCommandPalette();
const isPhone = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Button
    unstyled
    class="command-palette-trigger"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+P Meta+P"
    @click="open()"
  >
    <Sheet
      tag="span"
      bg-color="search"
      border
      border-color="strong"
      rounded="control"
      class="command-palette-trigger-surface"
    >
      <Flex tag="span" align="center" gap="small" class="command-palette-trigger-content">
        <Flex tag="span" align="center" justify="center" gap="small" class="command-palette-trigger-label">
          <IconSearch size="default" />
          <Block tag="span" class="command-palette-trigger-text">Search diskette</Block>
        </Flex>
        <Kbd v-if="!isPhone" aria-hidden="true">{{ isMac ? '⌘ P' : 'Ctrl P' }}</Kbd>
      </Flex>
    </Sheet>
  </Button>
</template>

<style scoped>
/* The command center: a search-shaped button in the middle of the bar */
.command-palette-trigger {
  width: clamp(240px, 38vw, 560px);
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  cursor: pointer;
}

.command-palette-trigger-surface {
  display: block;
  height: 30px;
  padding: 0 5px 0 10px;
  transition:
    background var(--dur-instant) var(--ease),
    border-color var(--dur-instant) var(--ease);
}

.command-palette-trigger:hover .command-palette-trigger-surface {
  background: var(--hover);
}

.command-palette-trigger-content {
  height: 100%;
  color: var(--text-dim);
  transition: color var(--dur-instant) var(--ease);
}

.command-palette-trigger:hover .command-palette-trigger-content {
  color: var(--text);
}

.command-palette-trigger-label {
  flex: 1;
  min-width: 0;
}

.command-palette-trigger-text {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 760px) {
  .command-palette-trigger {
    width: 100%;
  }

  .command-palette-trigger-surface {
    height: 36px;
  }
}
</style>
