<script setup>
// The About category of the Settings dialog, which says what the About dialog says.
import AboutDetails from '@/components/about/AboutDetails.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
</script>

<template>
  <SettingsSection title="About">
    <SettingsCard>
      <AboutDetails class="settings-about-section-details" />
    </SettingsCard>
  </SettingsSection>
</template>

<style scoped>
.settings-about-section-details {
  padding: var(--space-2) 0;
}
</style>
