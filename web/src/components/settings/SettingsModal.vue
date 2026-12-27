<script setup>
// The Settings dialog: a sidebar of categories beside the chosen one. On a phone it lists the categories, and a picked
// one replaces the list.
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalHeader from '@/components/containers/ModalHeader.vue';
import Button from '@/components/controls/Button.vue';
import CloseButton from '@/components/controls/CloseButton.vue';
import IconArrowLeft from '@/components/icons/IconArrowLeft.vue';
import SettingsAboutSection from '@/components/settings/SettingsAboutSection.vue';
import SettingsAppearanceSection from '@/components/settings/SettingsAppearanceSection.vue';
import SettingsBoardSection from '@/components/settings/SettingsBoardSection.vue';
import SettingsDetailsSection from '@/components/settings/SettingsDetailsSection.vue';
import SettingsProjectSection from '@/components/settings/SettingsProjectSection.vue';
import SettingsSidebar from '@/components/settings/SettingsSidebar.vue';
import { useSettingsCategories } from '@/composables/useSettingsCategories.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const SECTIONS = {
  appearance: SettingsAppearanceSection,
  board: SettingsBoardSection,
  project: SettingsProjectSection,
  details: SettingsDetailsSection,
  about: SettingsAboutSection,
};

const { isOpen, close } = useSettingsModal();
const { chosen, isPhone, isListShown, heading, showList } = useSettingsCategories();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal
        v-if="isOpen"
        :max-width="780"
        aria-label="Settings"
        content-class="settings-modal-dialog"
        data-component="SettingsModal"
        @close="close"
      >
        <ModalHeader v-if="isPhone" :title="heading">
          <template v-if="!isListShown" #prepend>
            <Button v-autofocus aria-label="Back to Settings" icon @click="showList"><IconArrowLeft /></Button>
          </template>
        </ModalHeader>
        <Flex class="settings-modal-window" gap="none">
          <SettingsSidebar v-if="!isPhone || isListShown" />
          <ModalBody
            v-if="!isPhone || !isListShown"
            id="settings-panel"
            :key="chosen"
            :aria-labelledby="isPhone ? undefined : `settings-tab-${chosen}`"
            :role="isPhone ? undefined : 'tabpanel'"
            class="settings-modal-panel"
          >
            <component :is="SECTIONS[chosen]" />
          </ModalBody>
          <Block v-if="!isPhone" class="settings-modal-close">
            <CloseButton @click="close" />
          </Block>
        </Flex>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* One box for every category: a longer one scrolls inside it. */
:deep(.settings-modal-dialog) {
  position: relative;
  height: min(480px, var(--modal-cap));
}

:deep(.settings-modal-dialog > *) {
  flex: 1;
}

.settings-modal-window {
  flex: 1;
  min-height: 0;
}

.settings-modal-panel {
  min-width: 0;
  margin: 0;
  padding: 22px 60px var(--space-5) var(--space-5);
}

.settings-modal-close {
  position: absolute;
  top: var(--space-3);
  right: 14px;
}

@media (max-width: 760px) {
  .settings-modal-panel {
    padding: var(--space-4) 14px var(--space-5);
  }
}
</style>
