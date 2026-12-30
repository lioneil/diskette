<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconLinkOff from '@/components/icons/IconLinkOff.vue';
import { useMarkdownEditorLink } from '@/composables/useMarkdownEditorLink.js';

// The Markdown editor's link box, under the toolbar while it is open: the address, and applying or removing it.
const { isOpen, href, error, hasLink, close, apply, remove } = useMarkdownEditorLink();
</script>

<template>
  <Sheet
    v-if="isOpen"
    aria-label="Link"
    border
    border-color="strong"
    class="markdown-editor-link"
    data-popover="link"
    elevation="float"
    role="group"
    rounded="float"
  >
    <TextField
      v-model="href"
      :error-messages="error"
      aria-label="Link address"
      autocomplete="off"
      autofocus="select"
      hide-details="auto"
      inputmode="url"
      placeholder="Paste or type an address"
      spellcheck="false"
      @cancel="close"
      @commit="apply"
    >
      <template #append>
        <Flex gap="small">
          <Button :disabled="!hasLink" aria-label="Remove link" icon @click="remove"><IconLinkOff /></Button>
          <Button aria-label="Apply" color="primary" icon variant="solid" @click="apply"><IconCheck /></Button>
        </Flex>
      </template>
    </TextField>
  </Sheet>
</template>

<style scoped>
.markdown-editor-link {
  position: absolute;
  top: calc(100% + 4px);
  left: 6px;
  width: min(380px, calc(100% - 12px));
  padding: 8px;
}
</style>
