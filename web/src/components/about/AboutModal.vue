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
import IllustrationDiskette from '@/components/illustrations/IllustrationDiskette.vue';
import { useAboutModal } from '@/composables/useAboutModal.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The About modal: the Diskette mark, a one-line description, and the running version, the license and the source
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
      <Modal v-if="isOpen" title="About Diskette" autofocus-close @close="close">
        <ModalBody>
          <Flex direction="column" align="center" gap="default" class="about-modal-body">
            <IllustrationDiskette class="about-modal-logo" />
            <Block tag="h3" class="about-modal-name">Diskette</Block>
            <Block tag="p" class="about-modal-description">
              A local-first issue tracker that keeps its tickets as markdown files in your git repo.
            </Block>
            <DescriptionList columns="auto auto" class="about-modal-facts">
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
  width: 72px;
  height: 72px;
  --illustration-ink: var(--brand-ink);
}

.about-modal-name {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title);
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.1;
  color: var(--heading);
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
