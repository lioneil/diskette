<script setup>
// The Project section of the Settings dialog: the choices kept with the project in `.diskette/config.yml`. It has the
// Sprints card, whose switch turns sprints on or off for the whole project and is disabled on a board that cannot write.
import Switch from '@/components/controls/Switch.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

const { canWrite } = useMeta();
const { isUsingSprints, setUsingSprints } = useSprintsSetting();
</script>

<template>
  <SettingsSection title="Project">
    <template #text>
      Kept in <code class="settings-project-section-code">.diskette/config.yml</code> with the project.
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
</template>

<style scoped>
.settings-project-section-code {
  font-family: var(--font-mono);
  font-size: 0.92em;
  overflow-wrap: anywhere;
}
</style>
