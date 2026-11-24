<script setup>
// The Settings dialog: the theme, the Done column window, whether the lanes show epics, the project's sprints setting and
// the board's details.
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
import Switch from '@/components/controls/Switch.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSun from '@/components/icons/IconSun.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useDoneWindow } from '@/composables/useDoneWindow.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useTheme } from '@/composables/useTheme.js';

const { meta, canWrite } = useMeta();
const { theme, setTheme } = useTheme();
const { isOpen, close, address, keysLine } = useSettingsModal();
const { setting } = useDoneWindow();
const { isShowingEpics } = useBoardEpics();
const { isUsingSprints, setUsingSprints } = useSprintsSetting();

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
              text="Choose the board's colors. System follows your computer's light or dark setting."
            >
              <SettingsCard v-slot="{ titleId }" title="Theme">
                <ButtonGroup grow gap="small" :aria-labelledby="titleId">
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
              </SettingsCard>
            </SettingsSection>
            <SettingsSection title="Board" text="Choose which tickets the lanes show.">
              <SettingsCard>
                <RadioGroup v-model="setting" label="Done column">
                  <RadioOption value="sprint" hint="Falls back to the last 14 days when no sprint is active.">
                    Active sprint
                  </RadioOption>
                  <RadioOption value="days">Last 14 days</RadioOption>
                </RadioGroup>
              </SettingsCard>
              <SettingsCard title="Epics">
                <Switch
                  v-model="isShowingEpics"
                  label="Show epics on the board"
                  hint="The Planning page's Epics card lists every epic."
                />
              </SettingsCard>
            </SettingsSection>
            <SettingsSection title="Project">
              <template #text>
                Kept in <code class="settings-modal-code">.diskette/config.yml</code> with the project.
              </template>
              <SettingsCard title="Sprints">
                <Switch
                  :model-value="isUsingSprints"
                  label="Use sprints"
                  hint="View and manage the sprints for the tickets."
                  :disabled="!canWrite"
                  @update:model-value="setUsingSprints"
                />
              </SettingsCard>
            </SettingsSection>
            <SettingsSection v-if="meta" title="This board">
              <template #text>
                The board reads these when <code class="settings-modal-code">diskette serve</code> starts.
              </template>
              <SettingsCard>
                <DescriptionList>
                  <DescriptionTerm muted>Project</DescriptionTerm>
                  <DescriptionDetails class="settings-modal-detail">{{ meta.name }}, {{ keysLine }}</DescriptionDetails>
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
                    Nobody yet, set with <code class="settings-modal-code">diskette whoami</code>
                  </DescriptionDetails>
                </DescriptionList>
              </SettingsCard>
            </SettingsSection>
          </Flex>
        </ModalBody>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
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
