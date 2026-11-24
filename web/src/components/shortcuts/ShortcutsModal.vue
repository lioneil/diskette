<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';
import Flex from '@/components/containers/Flex.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import KeyCombo from '@/components/display/KeyCombo.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

/**
 * The Keyboard shortcuts list: one titled section per group of the shared shortcut table, the same rows the key
 * handlers read. Rows that change tickets are left out for a viewer without write access, and the Planning rows and
 * group are left out while the project uses no sprints.
 */
const { isOpen, close } = useShortcutsModal();
const { canWrite } = useMeta();
const { visibleGroups } = useShortcutTable();
const { isUsingSprints } = useSprintsSetting();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" title="Keyboard shortcuts" autofocus-close @close="close">
        <ModalBody>
          <Flex direction="column" gap="x-large">
            <Flex
              v-for="g in visibleGroups(canWrite, isUsingSprints)"
              :key="g.scope"
              tag="section"
              direction="column"
              gap="default"
              :aria-labelledby="`keys-${g.scope}`"
            >
              <SectionLabel :id="`keys-${g.scope}`" tag="h3">{{ g.title }}</SectionLabel>
              <DescriptionList columns="1fr auto" gap="default" column-gap="x-large">
                <template v-for="r in g.rows" :key="r.label">
                  <DescriptionTerm>{{ r.label }}</DescriptionTerm>
                  <DescriptionDetails align="end">
                    <KeyCombo :keys="r.keys" />
                  </DescriptionDetails>
                </template>
              </DescriptionList>
            </Flex>
          </Flex>
        </ModalBody>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>
