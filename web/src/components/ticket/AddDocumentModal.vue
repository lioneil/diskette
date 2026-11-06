<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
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
      <Modal v-if="isOpen" :title="`Add a document to ${code}`" :max-width="440" @close="close">
        <ModalBody>
          <template v-if="kinds.length">
            <p id="add-doc-help">Pick a document type. Arrow keys move, Enter picks.</p>
            <div
              class="dk-kinds"
              role="listbox"
              tabindex="0"
              aria-labelledby="add-doc-help"
              :aria-activedescendant="`doc-kind-${selected}`"
              @keydown="onKeydown"
            >
              <div
                v-for="(k, i) in kinds"
                :id="`doc-kind-${i}`"
                :key="k"
                class="dk-kind-opt"
                role="option"
                :aria-selected="i === selected"
                @mousemove="select(i)"
                @click="pick(k)"
              >
                <IconFileText class="add-document-modal-kind-icon" />{{ k.charAt(0).toUpperCase() + k.slice(1) }}
              </div>
            </div>
          </template>
          <p v-else>{{ code }} has every document type in the list.</p>
          <TextField
            v-model="newKind"
            autofocus
            label="New document type"
            hint="Name a new type, such as runbook."
            :error-messages="error"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            @commit="submit"
          >
            <template #append><Button variant="outline" @click="submit">Add</Button></template>
          </TextField>
        </ModalBody>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-kinds {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 3px;
  margin: 0 0 14px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--bg);
}
.dk-kind-opt {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: var(--radius-control);
  color: var(--text);
  font-size: var(--fs-ui);
  cursor: pointer;
}
.add-document-modal-kind-icon {
  font-size: 18px;
  color: var(--text-dim);
}
.dk-kind-opt[aria-selected='true'] {
  background: var(--accent-soft);
  color: var(--accent);
}
.dk-kind-opt[aria-selected='true'] .add-document-modal-kind-icon {
  color: var(--accent);
}
.dk-kinds:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
</style>
