<script setup>
import Block from '@/components/containers/Block.vue';
import DescriptionDetails from '@/components/containers/DescriptionDetails.vue';
import DescriptionList from '@/components/containers/DescriptionList.vue';
import DescriptionTerm from '@/components/containers/DescriptionTerm.vue';
import Flex from '@/components/containers/Flex.vue';
import ExternalLink from '@/components/controls/ExternalLink.vue';
import { useAboutDetails } from '@/composables/useAboutDetails.js';

/**
 * What About says: the Diskette combomark, a one-line description, and the running version, the license and the source
 * address. The Version row is left out when the server reports no version, and says when a newer release is out.
 */
const { version, newerVersion } = useAboutDetails();
</script>

<template>
  <Flex align="center" class="about-details" direction="column" gap="default">
    <Block aria-label="Diskette" class="about-details-logo" role="img" />
    <Block class="about-details-description" tag="p">
      A local-first issue tracker that keeps its tickets as markdown files in your git repo.
    </Block>
    <DescriptionList class="about-details-facts" columns="auto auto">
      <template v-if="version">
        <DescriptionTerm muted>Version</DescriptionTerm>
        <DescriptionDetails>
          {{ version }}
          <Block v-if="newerVersion">Diskette {{ newerVersion }} is out: run diskette self-update</Block>
        </DescriptionDetails>
      </template>
      <DescriptionTerm muted>License</DescriptionTerm>
      <DescriptionDetails>
        <ExternalLink href="https://github.com/lioneil/diskette/blob/main/LICENSE">GNU GPL v3.0 only</ExternalLink>
      </DescriptionDetails>
      <DescriptionTerm muted>Source</DescriptionTerm>
      <DescriptionDetails>
        <ExternalLink href="https://github.com/lioneil/diskette" icon>github.com/lioneil/diskette</ExternalLink>
      </DescriptionDetails>
    </DescriptionList>
  </Flex>
</template>

<style scoped>
.about-details {
  text-align: center;
}

.about-details-logo {
  width: 100%;
  max-width: 280px;
  aspect-ratio: 792 / 208;
  background: var(--brand-combomark) center / contain no-repeat;
}

.about-details-description {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-dim);
}

.about-details .about-details-facts {
  margin-top: var(--space-5);
  font-size: var(--fs-ui);
  text-align: left;
}
</style>
