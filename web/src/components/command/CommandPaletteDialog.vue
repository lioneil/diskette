<script setup>
import ColumnStatus from '@/components/board/ColumnStatus.vue';
import Flex from '@/components/containers/Flex.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import ModalHeader from '@/components/containers/ModalHeader.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import HighlightedText from '@/components/controls/HighlightedText.vue';
import KeyHint from '@/components/controls/KeyHint.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import Kbd from '@/components/display/Kbd.vue';
import KeyCombo from '@/components/display/KeyCombo.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import Banner from '@/components/feedback/Banner.vue';
import EmptyMessage from '@/components/feedback/EmptyMessage.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconSquareTerminal from '@/components/icons/IconSquareTerminal.vue';
import TicketLine from '@/components/ticket/TicketLine.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useCommandPaletteQuery } from '@/composables/useCommandPaletteQuery.js';
import { useListNavigation } from '@/composables/useListNavigation.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useTicketSearch } from '@/composables/useTicketSearch.js';

// The palette's dialog, mounted each time the palette opens so every opening starts fresh. Empty, it lists
// the tickets opened lately; text searches tickets; a leading > switches to commands.
const { close } = useCommandPalette();
const { query, commandMode, term, choose } = useCommandPaletteQuery();
const { tickets } = useBoard();

const { items, ticketItems, commandItems, group, searched, parts } = useTicketSearch(term, commandMode);
const { selected, select, runAt, onKeydown } = useListNavigation(items, choose, 'pal-o-', [term, commandMode]);
const isWide = useMediaQuery('(min-width: 761px)');
</script>

<template>
  <Modal aria-label="Command palette" location="top" :sheet="false" :max-width="640" @close="close">
    <ModalHeader>
      <SearchInput
        v-model="query"
        size="large"
        variant="plain"
        autofocus
        :shortcut="false"
        :placeholder="commandMode ? 'Type a command' : 'Search tickets by code or title'"
        aria-label="Search tickets, or type > for commands"
        role="combobox"
        aria-expanded="true"
        aria-controls="pal-list"
        aria-autocomplete="list"
        :aria-activedescendant="items.length ? `pal-o-${selected}` : undefined"
        spellcheck="false"
        @keydown="onKeydown"
      >
        <template #prepend>
          <IconSearch />
          <Sheet
            v-if="commandMode"
            tag="span"
            bg-color="primary-soft"
            rounded="x-small"
            role="img"
            aria-label="Commands"
            title="Commands"
            class="command-palette-dialog-mode"
          >
            <Flex tag="span" align="center" justify="center" class="command-palette-dialog-mode-glyph">
              <IconSquareTerminal size="default" />
            </Flex>
          </Sheet>
        </template>
      </SearchInput>
    </ModalHeader>
    <ModalBody id="pal-list" role="listbox" aria-label="Results" class="command-palette-dialog-list">
      <SectionLabel v-if="!commandMode && items.length" role="presentation" class="command-palette-dialog-group">{{
        group
      }}</SectionLabel>
      <template v-if="commandMode">
        <Button
          v-for="(c, i) in commandItems"
          :id="`pal-o-${i}`"
          :key="c.label"
          unstyled
          class="command-palette-dialog-row"
          role="option"
          tabindex="-1"
          :aria-selected="i === selected"
          @mousemove="select(i)"
          @click="runAt(i)"
        >
          <Flex tag="span" align="center" gap="small">
            <component :is="c.icon" size="default" class="command-palette-dialog-row-icon" />
            <HighlightedText :parts="parts(c.label, term)" class="command-palette-dialog-row-title" />
            <KeyCombo :keys="c.kbd || []" class="command-palette-dialog-row-meta" />
          </Flex>
        </Button>
        <EmptyMessage v-if="!commandItems.length" centered>No command matches “{{ term }}”.</EmptyMessage>
      </template>
      <template v-else>
        <Button
          v-for="(t, i) in ticketItems"
          :id="`pal-o-${i}`"
          :key="t.code"
          unstyled
          class="command-palette-dialog-row"
          role="option"
          tabindex="-1"
          :aria-selected="i === selected"
          @mousemove="select(i)"
          @click="runAt(i)"
        >
          <TicketLine :ticket="t">
            <template #code>
              <HighlightedText :parts="parts(t.code, term)" class="command-palette-dialog-row-code" />
            </template>
            <template #title>
              <HighlightedText :parts="parts(t.title, term)" />
            </template>
            <template #end>
              <ColumnStatus :column="t.column" class="command-palette-dialog-row-meta" />
            </template>
          </TicketLine>
        </Button>
        <EmptyMessage v-if="searched && !ticketItems.length" centered>
          No ticket matches “{{ term }}”. Try a code like {{ tickets[0]?.code || 'ABC-0001' }}.
        </EmptyMessage>
      </template>
    </ModalBody>
    <Banner
      v-if="!commandMode && !term"
      color="info"
      inset
      location="bottom"
      role="status"
      title="Type > to run a command"
    >
      <template #icon><IconSquareTerminal size="large" /></template>
    </Banner>
    <ModalFooter v-if="isWide" justify="start">
      <Flex wrap align="center" gap="large">
        <KeyHint>
          <template #keys><KeyCombo :keys="['↑', '↓']" /></template>
          Move
        </KeyHint>
        <KeyHint>
          <template #keys><Kbd>Enter</Kbd></template>
          {{ commandMode ? 'Run' : 'Open' }}
        </KeyHint>
        <KeyHint>
          <template #keys><Kbd>&gt;</Kbd></template>
          Commands
        </KeyHint>
        <KeyHint>
          <template #keys><Kbd>Esc</Kbd></template>
          Close
        </KeyHint>
      </Flex>
    </ModalFooter>
  </Modal>
</template>

<style scoped>
/* ---------- Command palette, opened over the command center ---------- */
.command-palette-dialog-list {
  max-height: calc(52vh + 2 * var(--modal-body-focus-room));
  padding: calc(6px + var(--modal-body-focus-room)) calc(8px + var(--modal-body-focus-room))
    calc(10px + var(--modal-body-focus-room));
}

.command-palette-dialog-group {
  margin: 0;
  padding: 10px 10px 4px;
}

.command-palette-dialog-row {
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  font: inherit;
  font-size: var(--fs-md);
  text-align: left;
  color: var(--text);
  cursor: pointer;
}

.command-palette-dialog-row[aria-selected='true'] {
  background: var(--accent-soft);
  color: var(--accent);
}

.command-palette-dialog-row-icon {
  color: var(--text-dim);
}

.command-palette-dialog-row[aria-selected='true'] .command-palette-dialog-row-icon,
.command-palette-dialog-row[aria-selected='true'] .command-palette-dialog-row-code {
  color: var(--accent);
}

.command-palette-dialog-row-title {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.command-palette-dialog-row-meta {
  flex-shrink: 0;
  margin-left: auto;
  font-size: 12px;
  color: var(--text-dim);
}

.command-palette-dialog-mode {
  flex-shrink: 0;
}

.command-palette-dialog-mode-glyph {
  width: 24px;
  height: 24px;
  color: var(--accent);
}

@media (max-width: 760px) {
  .command-palette-dialog-row {
    padding: 11px 10px;
  }

  .command-palette-dialog-row-meta {
    display: none;
  }
}
</style>
