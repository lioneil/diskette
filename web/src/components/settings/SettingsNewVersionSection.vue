<script setup>
// The New version category of the Settings dialog: the newer release, how to update to it and its release notes.
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Sheet from '@/components/containers/Sheet.vue';
import CopyButton from '@/components/controls/CopyButton.vue';
import ExternalLink from '@/components/controls/ExternalLink.vue';
import SettingsCard from '@/components/settings/SettingsCard.vue';
import SettingsSection from '@/components/settings/SettingsSection.vue';
import { useSettingsNewVersionSection } from '@/composables/useSettingsNewVersionSection.js';

const { version, newerVersion, command, notesHref, copyCommand } = useSettingsNewVersionSection();
</script>

<template>
  <SettingsSection title="New version">
    <SettingsCard>
      <Block class="settings-new-version-section-title" tag="h4">Diskette {{ newerVersion }} is out</Block>
      <Block class="settings-new-version-section-text" tag="p">This board runs {{ version }}.</Block>
      <List class="settings-new-version-section-steps" gap="default" tag="ol">
        <ListItem>
          Update Diskette in a terminal:
          <Sheet bg-color="bg" border class="settings-new-version-section-command" rounded="small">
            <Flex align="center" gap="small" justify="space-between">
              <code class="settings-new-version-section-code">{{ command }}</code>
              <CopyButton :copy="copyCommand" aria-label="Copy the command" size="small" title="Copy" />
            </Flex>
          </Sheet>
        </ListItem>
        <ListItem>
          If you started this board with <code class="settings-new-version-section-code">diskette serve</code>, restart
          it.
        </ListItem>
      </List>
      <ExternalLink :href="notesHref" class="settings-new-version-section-link" icon>
        Read the release notes
      </ExternalLink>
    </SettingsCard>
  </SettingsSection>
</template>

<style scoped>
.settings-new-version-section-title {
  margin: 0;
  font-size: var(--fs-title-sm);
  font-weight: 700;
}

.settings-new-version-section-text {
  margin: 0 0 var(--space-3);
  font-size: var(--fs-ui);
  color: var(--text-dim);
  line-height: 1.5;
}

.settings-new-version-section-steps {
  padding-left: var(--space-5);
  list-style: decimal;
  font-size: var(--fs-ui);
  line-height: 1.5;
}

.settings-new-version-section-command {
  margin-top: var(--space-1-5);
  padding: var(--space-1) var(--space-1) var(--space-1) var(--space-3);
}

.settings-new-version-section-code {
  font-family: var(--font-mono);
  font-size: 0.92em;
  overflow-wrap: anywhere;
}

/* The link is as wide as its text, so the space beside it does not open it. */
.settings-new-version-section-link {
  align-self: flex-start;
  font-size: var(--fs-ui);
}
</style>
