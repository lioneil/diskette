<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import AboutDetails from '@/components/about/AboutDetails.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import { useAboutModal } from '@/composables/useAboutModal.js';

// The About dialog, with what About says and a Close button.
const { isOpen, close } = useAboutModal();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" autofocus-close title="About Diskette" @close="close">
        <ModalBody>
          <AboutDetails />
        </ModalBody>
        <ModalFooter>
          <Button variant="solid" @click="close()">Close</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
