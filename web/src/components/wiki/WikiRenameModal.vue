<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Modal from '@/components/containers/Modal.vue';
import ModalBody from '@/components/containers/ModalBody.vue';
import ModalFooter from '@/components/containers/ModalFooter.vue';
import Button from '@/components/controls/Button.vue';
import TextField from '@/components/controls/TextField.vue';
import SectionLabel from '@/components/display/SectionLabel.vue';
import { useWikiRename } from '@/composables/useWikiRename.js';

/**
 * The dialog that renames or moves a wiki page by its path. Enter in the field renames. When something is left to look
 * at, it lists the files that could not be updated and the links that now open another page.
 */

const { isOpen, name, error, isBusy, result, summary, close, submit } = useWikiRename(true);
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :max-width="440" :title="result ? 'Page renamed' : 'Rename page'" @close="close">
        <template v-if="!result">
          <ModalBody tag="form" @submit.prevent="submit">
            <TextField
              v-model="name"
              :error-messages="error"
              autocomplete="off"
              autofocus="select"
              data-wiki-rename-name
              hint="Use / for folders, such as work/onboarding"
              label="Name"
              required
              spellcheck="false"
              @commit="submit"
            />
          </ModalBody>
          <ModalFooter>
            <Button @click="close">Cancel</Button>
            <Button :aria-busy="isBusy" :disabled="isBusy" color="primary" variant="solid" @click="submit">
              Rename
            </Button>
          </ModalFooter>
        </template>
        <template v-else>
          <ModalBody>
            <Flex class="wiki-rename-modal-result" direction="column" gap="large">
              <Block>{{ summary }}</Block>
              <Flex v-if="result.failed.length" direction="column" gap="x-small" tag="section">
                <SectionLabel tag="h3">Could not be updated</SectionLabel>
                <List gap="x-small">
                  <ListItem v-for="file in result.failed" :key="file.path">{{ file.path }}</ListItem>
                </List>
              </Flex>
              <Flex v-if="result.retargeted.length" direction="column" gap="x-small" tag="section">
                <SectionLabel tag="h3">Now open another page</SectionLabel>
                <List gap="x-small">
                  <ListItem v-for="(link, at) in result.retargeted" :key="at">
                    {{ link.link }} in {{ link.path }} opens {{ link.opens }}
                  </ListItem>
                </List>
              </Flex>
            </Flex>
          </ModalBody>
          <ModalFooter>
            <Button data-wiki-rename-close @click="close">Close</Button>
          </ModalFooter>
        </template>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
/* A long path has no space to break at */
.wiki-rename-modal-result {
  overflow-wrap: anywhere;
}
</style>
