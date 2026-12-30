<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import { useWikiNewPage } from '@/composables/useWikiNewPage.js';
import { useWikiNewPageLoad } from '@/composables/useWikiNewPageLoad.js';

/** The dialog that creates a wiki page from one name, where / makes folders. Enter in the field creates. */

const { isOpen, name, error, isBusy, open, close, submit } = useWikiNewPage();
// Opens with the name a link asked for.
useWikiNewPageLoad(open);
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :max-width="440" title="New page" @close="close">
        <ModalBody tag="form" @submit.prevent="submit">
          <TextField
            v-model="name"
            :error-messages="error"
            autocomplete="off"
            autofocus
            data-wiki-page-name
            hint="Use / for folders, such as work/onboarding"
            label="Name"
            required
            spellcheck="false"
            @commit="submit"
          />
        </ModalBody>
        <ModalFooter>
          <Button @click="close">Cancel</Button>
          <Button :disabled="isBusy" color="primary" variant="solid" @click="submit">Create</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
