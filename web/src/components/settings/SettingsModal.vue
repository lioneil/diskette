<script setup>
// The Settings dialog: the theme, the Done column window, the drawer's fields layout and the board's details.
import { computed } from 'vue';
import FadeTransition from '@/components/animations/FadeTransition.vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';
import Modal from '@/components/containers/Modal.vue';
import Flex from '@/components/containers/Flex.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import Button from '@/components/controls/Button.vue';
import ButtonGroup from '@/components/controls/ButtonGroup.vue';
import RadioGroup from '@/components/controls/RadioGroup.vue';
import RadioOption from '@/components/controls/RadioOption.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSun from '@/components/icons/IconSun.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useDoneWindow } from '@/composables/useDoneWindow.js';
import { useFieldsLayout } from '@/composables/useFieldsLayout.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useTheme } from '@/composables/useTheme.js';

const { meta } = useMeta();
const { theme, setTheme } = useTheme();
const { isOpen, close, address } = useSettingsModal();
const { setting } = useDoneWindow();
const { setting: fieldsSetting } = useFieldsLayout();

/** @type {{ key: 'system' | 'light' | 'dark', label: string, icon: import('vue').Component }[]} */
const themes = [
  { key: 'system', label: 'System', icon: IconMonitor },
  { key: 'light', label: 'Light', icon: IconSun },
  { key: 'dark', label: 'Dark', icon: IconMoon },
];
const me = computed(() => meta.value?.me);
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal
        v-if="isOpen"
        title="Settings"
        :max-width="640"
        max-height="min(860px, calc(100dvh - 40px))"
        @close="close"
      >
        <ModalBody>
          <Flex direction="column">
            <SettingsSection
              title="Appearance"
              text="The board's color theme. Applied immediately and remembered in this browser; System follows your computer's light or dark setting."
            >
              <strong id="theme-lbl" class="settings-modal-theme-title">Theme</strong>
              <ButtonGroup grow gap="small" aria-labelledby="theme-lbl">
                <Button
                  v-for="t in themes"
                  :key="t.key"
                  v-autofocus="theme === t.key"
                  depressed
                  class="settings-modal-theme-button"
                  :active="theme === t.key"
                  @click="setTheme(t.key)"
                >
                  <component :is="t.icon" size="default" /> {{ t.label }}
                </Button>
              </ButtonGroup>
            </SettingsSection>
            <SettingsSection
              title="Board"
              text="Which tickets the Done column shows. Remembered in this browser. The button at the foot of the column shows the rest."
            >
              <RadioGroup v-model="setting" label="Done column">
                <RadioOption value="sprint" hint="Falls back to the last 14 days when no sprint is active.">
                  Active sprint
                </RadioOption>
                <RadioOption value="days">Last 14 days</RadioOption>
              </RadioGroup>
            </SettingsSection>
            <SettingsSection
              title="Ticket drawer"
              text="Where a ticket's fields are shown in a wide drawer. Remembered in this browser."
            >
              <RadioGroup v-model="fieldsSetting" label="Fields">
                <RadioOption value="wrap">Wrapped in the description</RadioOption>
                <RadioOption value="pane" hint="Below 680 px the fields run across under the title.">
                  In a side pane
                </RadioOption>
              </RadioGroup>
            </SettingsSection>
            <SettingsSection v-if="meta" title="This board">
              <template #text>
                Where the board reads from. Set when <code class="settings-modal-code">diskette serve</code> starts.
              </template>
              <DescriptionList>
                <DescriptionTerm muted>Project</DescriptionTerm>
                <DescriptionDetails class="settings-modal-detail"
                  >{{ meta.name }}, key {{ meta.key }}</DescriptionDetails
                >
                <DescriptionTerm muted>Folder</DescriptionTerm>
                <DescriptionDetails class="settings-modal-detail">
                  <code class="settings-modal-code">{{ meta.dir }}</code>
                </DescriptionDetails>
                <DescriptionTerm muted>Served at</DescriptionTerm>
                <DescriptionDetails class="settings-modal-detail">
                  <code class="settings-modal-code">{{ address }}</code>
                </DescriptionDetails>
                <DescriptionTerm muted>You are</DescriptionTerm>
                <DescriptionDetails v-if="me" class="settings-modal-detail">
                  {{ me.handle }}, set with <code class="settings-modal-code">diskette whoami</code>
                </DescriptionDetails>
                <DescriptionDetails v-else class="settings-modal-detail">
                  nobody yet, set it with <code class="settings-modal-code">diskette whoami</code>
                </DescriptionDetails>
              </DescriptionList>
            </SettingsSection>
          </Flex>
        </ModalBody>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.settings-modal-theme-title {
  font-size: var(--fs-ui);
  font-weight: 600;
}

.settings-modal-detail {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.settings-modal-code {
  font-family: var(--font-mono);
  font-size: 0.92em;
  overflow-wrap: anywhere;
}

@media (max-width: 760px) {
  .settings-modal-theme-button {
    min-height: 40px;
  }
}
</style>
