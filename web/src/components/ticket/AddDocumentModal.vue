<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import { useAddDocumentModal } from '@/composables/useAddDocumentModal.js';

const { isOpen, code, kinds, newKind, error, selected, pick, submit, close, select, onKeydown } = useAddDocumentModal();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :max-width="440" :title="`Add a document to ${code}`" @close="close">
        <ModalBody>
          <template v-if="kinds.length">
            <p id="add-doc-help">Pick a document type. Arrow keys move, Enter picks.</p>
            <Sheet
              :aria-activedescendant="`doc-kind-${selected}`"
              aria-labelledby="add-doc-help"
              bg-color="bg"
              border
              border-color="strong"
              class="add-document-modal-kinds"
              role="listbox"
              rounded="control"
              tabindex="0"
              @keydown="onKeydown"
            >
              <Flex direction="column" gap="x-small">
                <Flex
                  v-for="(k, i) in kinds"
                  :id="`doc-kind-${i}`"
                  :key="k"
                  :aria-selected="i === selected"
                  align="center"
                  class="add-document-modal-kind"
                  gap="small"
                  role="option"
                  @click="pick(k)"
                  @mousemove="select(i)"
                >
                  <IconFileText class="add-document-modal-kind-icon" size="large" />{{
                    k.charAt(0).toUpperCase() + k.slice(1)
                  }}
                </Flex>
              </Flex>
            </Sheet>
          </template>
          <p v-else>{{ code }} has every document type in the list.</p>
          <TextField
            v-model="newKind"
            :error-messages="error"
            autocapitalize="off"
            autocomplete="off"
            autofocus
            hint="Name a new type, such as runbook."
            label="New document type"
            spellcheck="false"
            @commit="submit"
          >
            <template #append><Button variant="solid" @click="submit">Add</Button></template>
          </TextField>
        </ModalBody>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.add-document-modal-kinds {
  padding: 3px;
  margin: 0 0 14px;
}
.add-document-modal-kind {
  padding: 8px 10px;
  border-radius: var(--radius-control);
  color: var(--text);
  font-size: var(--fs-ui);
  cursor: pointer;
}
.add-document-modal-kind-icon {
  color: var(--text-dim);
}
.add-document-modal-kind[aria-selected='true'] {
  background: var(--accent-soft);
  color: var(--accent);
}
.add-document-modal-kind[aria-selected='true'] .add-document-modal-kind-icon {
  color: var(--accent);
}
.add-document-modal-kinds:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
</style>
