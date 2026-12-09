<script setup>
// The Settings dialog: the theme, whether the lanes show epics, the project's sprints setting and the board's details.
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
import Switch from '@/components/controls/Switch.vue';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSave from '@/components/icons/IconSave.vue';
import IconSun from '@/components/icons/IconSun.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsProjectSection from '@/components/settings/SettingsProjectSection.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useTheme } from '@/composables/useTheme.js';

const { meta } = useMeta();
const { theme, setTheme } = useTheme();
const { isOpen, close, address, keysLine } = useSettingsModal();
const { isUsingSprints } = useSprintsSetting();
const { isShowingEpics } = useBoardEpics();

/** @type {{ key: 'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark', label: string, icon: import('vue').Component }[]} */
const themes = [
  { key: 'system', label: 'System', icon: IconMonitor },
  { key: 'light', label: 'Light', icon: IconSun },
  { key: 'dark', label: 'Dark', icon: IconMoon },
  { key: 'retro-light', label: 'Retro Light', icon: IconSave },
  { key: 'retro-dark', label: 'Retro Dark', icon: IconSave },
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
              text="Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo."
            >
              <SettingsCard v-slot="{ titleId }" title="Theme">
                <ButtonGroup grow wrap gap="small" :aria-labelledby="titleId">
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
              <SettingsCard title="Epics">
                <Switch
                  v-model="isShowingEpics"
                  label="Show epics on the board"
                  :hint="
                    isUsingSprints
                      ? `Epics show while no sprint is active. The Planning page's Epics card lists every epic.`
                      : 'The Tickets page lists every epic.'
                  "
                />
              </SettingsCard>
            </SettingsSection>
            <SettingsProjectSection />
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

/* Two rows: the first three buttons take a third of the row each, the last two half each. */
.settings-modal-theme-button:nth-child(-n + 3) {
  flex-basis: calc((100% - 2 * var(--space-2)) / 3 - 1px);
}

.settings-modal-theme-button:nth-child(n + 4) {
  flex-basis: calc((100% - var(--space-2)) / 2 - 1px);
}

@media (max-width: 760px) {
  .settings-modal-theme-button {
    min-height: 40px;
  }
}
</style>
