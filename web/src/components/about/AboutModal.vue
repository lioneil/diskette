<script setup>
import { computed } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';
import Flex from '@/components/containers/Flex.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import ExternalLink from '@/components/controls/ExternalLink.vue';
import { useAboutModal } from '@/composables/useAboutModal.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The About modal: the Diskette combomark, a one-line description, and the running version, the license and the source
 * address. The Version row is left out when the server reports no version, and says when a newer release is out.
 */
const { isOpen, close } = useAboutModal();
const { meta } = useMeta();
const version = computed(() => meta.value?.version ?? '');
const newerVersion = computed(() => meta.value?.newer_version ?? '');
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" autofocus-close title="About Diskette" @close="close">
        <ModalBody>
          <Flex align="center" class="about-modal-body" direction="column" gap="default">
            <Block aria-label="Diskette" class="about-modal-logo" role="img" />
            <Block class="about-modal-description" tag="p">
              A local-first issue tracker that keeps its tickets as markdown files in your git repo.
            </Block>
            <DescriptionList class="about-modal-facts" columns="auto auto">
              <template v-if="version">
                <DescriptionTerm muted>Version</DescriptionTerm>
                <DescriptionDetails>
                  {{ version }}
                  <Block v-if="newerVersion">Diskette {{ newerVersion }} is out: run diskette self-update</Block>
                </DescriptionDetails>
              </template>
              <DescriptionTerm muted>License</DescriptionTerm>
              <DescriptionDetails>
                <ExternalLink href="https://github.com/lioneil/diskette/blob/main/LICENSE"
                  >GNU GPL v3.0 only</ExternalLink
                >
              </DescriptionDetails>
              <DescriptionTerm muted>Source</DescriptionTerm>
              <DescriptionDetails>
                <ExternalLink href="https://github.com/lioneil/diskette" icon>github.com/lioneil/diskette</ExternalLink>
              </DescriptionDetails>
            </DescriptionList>
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button variant="solid" @click="close()">Close</Button>
        </ModalFooter>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.about-modal-body {
  text-align: center;
}

.about-modal-logo {
  width: 100%;
  max-width: 280px;
  aspect-ratio: 792 / 208;
  background: var(--brand-combomark) center / contain no-repeat;
}

.about-modal-description {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}

.about-modal-body .about-modal-facts {
  margin-top: var(--space-5);
  font-size: var(--fs-ui);
  text-align: left;
}
</style>
