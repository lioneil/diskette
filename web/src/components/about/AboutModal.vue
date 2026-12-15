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
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import IconExternalLink from '@/components/icons/IconExternalLink.vue';
import IllustrationDiskette from '@/components/illustrations/IllustrationDiskette.vue';
import { useAboutModal } from '@/composables/useAboutModal.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The About modal: the Diskette mark, a one-line description, and the running version, the license and the source
 * address. The Version row is left out when the server reports no version.
 */
const { isOpen, close } = useAboutModal();
const { meta } = useMeta();
const version = computed(() => meta.value?.version || '');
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
            <DescriptionList columns="auto auto" column-gap="large" class="about-modal-facts">
              <template v-if="version">
                <DescriptionTerm muted>Version</DescriptionTerm>
                <DescriptionDetails>{{ version }}</DescriptionDetails>
              </template>
              <DescriptionTerm muted>License</DescriptionTerm>
              <DescriptionDetails>
                <a
                  class="about-modal-link"
                  href="https://github.com/lioneil/diskette/blob/main/LICENSE"
                  target="_blank"
                  rel="noopener"
                  >GNU GPL v3.0 only<VisuallyHidden> (opens in a new tab)</VisuallyHidden></a
                >
              </DescriptionDetails>
              <DescriptionTerm muted>Source</DescriptionTerm>
              <DescriptionDetails>
                <a class="about-modal-link" href="https://github.com/lioneil/diskette" target="_blank" rel="noopener"
                  >github.com/lioneil/diskette<VisuallyHidden> (opens in a new tab)</VisuallyHidden
                  ><IconExternalLink size="default"
                /></a>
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
  max-width: 34ch;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}

.about-modal-facts {
  text-align: left;
}

.about-modal-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: inherit;
}
</style>
