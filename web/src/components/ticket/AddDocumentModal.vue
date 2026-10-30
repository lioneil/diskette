<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import Modal from '@/components/controls/Modal.vue';
import TextField from '@/components/controls/TextField.vue';
import IconFileText from '@/components/icons/IconFileText.vue';
import { useAddDocument } from '@/composables/useAddDocument.js';

const { isOpen, code, kinds, newKind, error, selected, pick, submit, close, select, onKeydown } = useAddDocument();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :title="`Add a document to ${code}`" backdrop-class="dk-dialog" @close="close">
        <div class="dialog-body">
          <template v-if="kinds.length">
            <p id="add-doc-help">Pick a document type. Arrow keys move, Enter picks.</p>
            <div
              v-autofocus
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
                <IconFileText class="i" />{{ k.charAt(0).toUpperCase() + k.slice(1) }}
              </div>
            </div>
          </template>
          <p v-else>{{ code }} has every document type in the list.</p>
          <div class="dk-new-kind-row">
            <TextField
              v-model="newKind"
              label="New document type"
              :error="error"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              @commit="submit"
            />
            <Button variant="outline" @click="submit">Add</Button>
          </div>
          <p v-if="!error" class="field-hint">Name a document type that is not listed, such as runbook.</p>
        </div>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-dialog :deep(.dialog) {
  max-width: 440px;
  max-height: calc(100dvh - 40px);
}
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
.dk-kind-opt .i {
  color: var(--text-dim);
}
.dk-kind-opt[aria-selected='true'] {
  background: var(--accent-soft);
  color: var(--accent);
}
.dk-kind-opt[aria-selected='true'] .i {
  color: var(--accent);
}
.dk-kinds:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
.dk-new-kind-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.dk-new-kind-row :deep(.field) {
  flex: 1;
  min-width: 0;
}
/* The field and its Add button share the height of the kit's one-line controls. */
.dk-new-kind-row :deep(.input),
.dk-new-kind-row :deep(.btn) {
  height: 40px;
}
@media (max-width: 760px) {
  .dk-new-kind-row :deep(.input) {
    font-size: 16px;
  }
  .backdrop.dk-dialog {
    align-items: flex-end;
    padding: 0;
  }
  .dk-dialog :deep(.dialog) {
    max-width: none;
    border-radius: var(--radius-dialog) var(--radius-dialog) 0 0;
    padding-bottom: calc(22px + env(safe-area-inset-bottom));
  }
}
</style>
