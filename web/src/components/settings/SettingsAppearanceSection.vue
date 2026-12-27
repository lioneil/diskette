<script setup>
// The Appearance category of the Settings dialog: the theme.
import SelectField from '@/components/controls/SelectField.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useTheme } from '@/composables/useTheme.js';
import { useThemeItems } from '@/composables/useThemeItems.js';

const { setTheme } = useTheme();
const { items: themeItems, current } = useThemeItems();
</script>

<template>
  <SettingsSection
    text="Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo."
    title="Appearance"
  >
    <SettingsCard v-slot="{ titleId }" title="Theme">
      <SelectField
        id="settings-appearance-section-theme"
        :aria-labelledby="`${titleId} settings-appearance-section-theme`"
        :items="themeItems"
        :value="current.label"
        hide-details
        name="Theme"
        @pick="setTheme"
        @step="setTheme"
      >
        <template #prepend><component :is="current.icon" size="default" /></template>
      </SelectField>
    </SettingsCard>
  </SettingsSection>
</template>
