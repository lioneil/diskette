<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import WikiRenameResult from '@/components/wiki/WikiRenameResult.vue';
import { useWikiRenameModal } from '@/composables/useWikiRenameModal.js';

/**
 * The dialog that renames or moves a wiki page by its path. Enter in the field renames. When something is left to look
 * at, it stays open with the report of the rename.
 */

const { isOpen, name, error, isBusy, result, close, submit } = useWikiRenameModal();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :max-width="440" :title="result ? 'Page renamed' : 'Rename page'" @close="close">
        <template v-if="!result">
          <ModalBody tag="form" @submit.prevent="submit">
            <TextField
              v-model="name"
              :error-messages="error"
              autocomplete="off"
              autofocus="select"
              data-wiki-rename-name
              hint="Use / for folders, such as work/onboarding"
              label="Name"
              required
              spellcheck="false"
              @commit="submit"
            />
          </ModalBody>
          <ModalFooter>
            <Button @click="close">Cancel</Button>
            <Button :aria-busy="isBusy" :disabled="isBusy" color="primary" variant="solid" @click="submit">
              Rename
            </Button>
          </ModalFooter>
        </template>
        <template v-else>
          <ModalBody>
            <WikiRenameResult />
          </ModalBody>
          <ModalFooter>
            <Button data-wiki-rename-close @click="close">Close</Button>
          </ModalFooter>
        </template>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
