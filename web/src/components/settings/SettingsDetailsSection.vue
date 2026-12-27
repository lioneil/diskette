<script setup>
// The This board category of the Settings dialog: the project, its folder, where the board is served and who you are.
import { computed } from 'vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useMeta } from '@/composables/useMeta.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { meta } = useMeta();
const { address, keysLine, identityLine } = useSettingsModal();
const me = computed(() => meta.value?.me);
</script>

<template>
  <SettingsSection title="This board">
    <template #text>
      The board reads these from the project and git while
      <code class="settings-details-section-code">diskette serve</code> runs.
    </template>
    <SettingsCard>
      <SkeletonLines v-if="!meta" aria-busy="true" />
      <DescriptionList v-else>
        <DescriptionTerm muted>Project</DescriptionTerm>
        <DescriptionDetails class="settings-details-section-detail">{{ meta.name }}, {{ keysLine }}</DescriptionDetails>
        <DescriptionTerm muted>Folder</DescriptionTerm>
        <DescriptionDetails class="settings-details-section-detail">
          <code class="settings-details-section-code">{{ meta.dir }}</code>
        </DescriptionDetails>
        <DescriptionTerm muted>Served at</DescriptionTerm>
        <DescriptionDetails class="settings-details-section-detail">
          <code class="settings-details-section-code">{{ address }}</code>
        </DescriptionDetails>
        <DescriptionTerm muted>You are</DescriptionTerm>
        <DescriptionDetails v-if="identityLine" class="settings-details-section-detail">
          {{ identityLine }}
        </DescriptionDetails>
        <DescriptionDetails v-else-if="me" class="settings-details-section-detail">
          {{ me.handle }}, set with <code class="settings-details-section-code">diskette whoami</code>
        </DescriptionDetails>
        <DescriptionDetails v-else class="settings-details-section-detail">
          Nobody yet, set with <code class="settings-details-section-code">diskette whoami</code>
        </DescriptionDetails>
      </DescriptionList>
    </SettingsCard>
  </SettingsSection>
</template>

<style scoped>
.settings-details-section-detail {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.settings-details-section-code {
  font-family: var(--font-mono);
  font-size: 0.92em;
  overflow-wrap: anywhere;
}
</style>
