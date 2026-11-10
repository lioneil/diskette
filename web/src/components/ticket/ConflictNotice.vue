<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import Markdown from '@/components/document/Markdown.vue';
import Banner from '@/components/feedback/Banner.vue';
import IconRefreshCw from '@/components/icons/IconRefreshCw.vue';
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue';
import { useToggle } from '@/composables/useToggle.js';

// The notice over an open edit (inset when it sits inside the editor's frame): the file changed on disk meanwhile (changed), or the save was refused because it
// did (conflict). theirs is the version on disk, shown as Markdown when markdown is set. A press on a button keeps
// the focus in the edit, so the title's blur does not save it first in browsers that do not focus a clicked button.
defineProps({
  /** The code of the ticket the notice is about. */
  code: { type: String, required: true },
  /** `changed` when the file changed on disk, `conflict` when the save was refused; any other state shows nothing. */
  state: { type: String, required: true },
  /** The version on disk. */
  theirs: { type: String, default: '' },
  /** Whether the version on disk is Markdown text, shown rendered. */
  markdown: { type: Boolean, default: false },
  /** Whether the notice sits inside the editor's frame, with no margin around it. */
  inset: { type: Boolean, default: false },
});

/**
 * The events the notice emits: `keep` and `take` pick a side of the conflict, `copy` copies the edit, and `reload`
 * takes the version on disk.
 *
 * @type {{(e: 'keep'): void, (e: 'take'): void, (e: 'copy'): void, (e: 'reload'): void}}
 */
const emit = defineEmits(['keep', 'take', 'copy', 'reload']);

const { isOn: isShowing, toggle } = useToggle();
</script>

<template>
  <Banner
    v-if="state === 'changed'"
    color="warning"
    role="status"
    :inset="inset"
    :location="inset ? 'bottom' : 'top'"
    :title="`${code} changed on disk`"
    :class="['conflict-notice', { 'conflict-notice-inset': inset }]"
  >
    <template #icon>
      <IconRefreshCw size="large" />
    </template>
    <Flex direction="column" gap="small">
      <Sheet v-if="isShowing" color="warning" variant="soft" rounded="small" class="conflict-notice-disk">
        <Markdown v-if="markdown" :source="theirs" />
        <template v-else>
          The title on disk is <strong>{{ theirs }}</strong
          >.
        </template>
      </Sheet>
      <Flex justify="end" wrap gap="small">
        <Button
          color="warning"
          variant="soft"
          size="x-small"
          :aria-expanded="isShowing"
          @mousedown.prevent
          @click="toggle"
        >
          {{ isShowing ? 'Hide changes' : 'Show changes' }}
        </Button>
        <Button color="warning" variant="soft" size="x-small" @mousedown.prevent @click="emit('reload')">Reload</Button>
      </Flex>
    </Flex>
  </Banner>
  <Banner
    v-else-if="state === 'conflict'"
    color="error"
    role="alert"
    :inset="inset"
    :location="inset ? 'bottom' : 'top'"
    :title="`${code} changed since you started editing`"
    :class="['conflict-notice', { 'conflict-notice-inset': inset }]"
  >
    <template #icon>
      <IconTriangleAlert size="large" />
    </template>
    <Flex justify="end" wrap gap="small">
      <Button color="error" variant="soft" size="x-small" @mousedown.prevent @click="emit('copy')">Copy mine</Button>
      <Button color="error" variant="soft" size="x-small" @mousedown.prevent @click="emit('take')">Take theirs</Button>
      <Button color="error" variant="soft" size="x-small" @mousedown.prevent @click="emit('keep')">Keep mine</Button>
    </Flex>
  </Banner>
</template>

<style scoped>
.conflict-notice {
  margin: 0 0 10px;
}
.conflict-notice-inset {
  margin: 0;
}
.conflict-notice-disk {
  padding: 8px 10px;
  max-height: 220px;
  overflow-y: auto;
}
</style>
