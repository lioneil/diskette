<script setup>
// The Board category of the Settings dialog: whether the lanes show epics.
import Switch from '@/components/controls/Switch.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

const { isUsingSprints } = useSprintsSetting();
const { isShowingEpics } = useBoardEpics();
</script>

<template>
  <SettingsSection text="Choose which tickets the lanes show." title="Board">
    <SettingsCard title="Epics">
      <Switch
        v-model="isShowingEpics"
        :hint="
          isUsingSprints
            ? `Epics show while no sprint is active. The Planning page's Epics card lists every epic.`
            : 'The Tickets page lists every epic.'
        "
        label="Show epics on the board"
      />
    </SettingsCard>
  </SettingsSection>
</template>
