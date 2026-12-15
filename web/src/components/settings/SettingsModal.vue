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
import SelectField from '@/components/controls/SelectField.vue';
import Switch from '@/components/controls/Switch.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsProjectSection from '@/components/settings/SettingsProjectSection.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useTheme } from '@/composables/useTheme.js';
import { useThemeItems } from '@/composables/useThemeItems.js';

const { meta } = useMeta();
const { setTheme } = useTheme();
const { items: themeItems, current } = useThemeItems();
const { isOpen, close, address, keysLine } = useSettingsModal();
const { isUsingSprints } = useSprintsSetting();
const { isShowingEpics } = useBoardEpics();
const me = computed(() => meta.value?.me);
/** The words after the handle in the You are row, by where the identity came from, as diskette whoami prints them. */
const sourceText = {
  team: 'the team member matching your git user',
  git: 'from your git user, not on the team',
  machine: 'from your machine login, not on the team',
};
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
                <SelectField
                  id="settings-modal-theme"
                  name="Theme"
                  autofocus
                  hide-details
                  :aria-labelledby="`${titleId} settings-modal-theme`"
                  :items="themeItems"
                  :value="current.label"
                  @pick="setTheme"
                  @step="setTheme"
                >
                  <template #prepend><component :is="current.icon" size="default" /></template>
                </SelectField>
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
                  <DescriptionDetails v-if="me && sourceText[me.source]" class="settings-modal-detail">
                    {{ me.handle }}, {{ sourceText[me.source] }}
                  </DescriptionDetails>
                  <DescriptionDetails v-else-if="me" class="settings-modal-detail">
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
</style>
