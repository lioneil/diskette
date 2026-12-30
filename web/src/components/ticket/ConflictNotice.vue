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
// did (conflict), or the file is gone (deleted). theirs is the version on disk, shown as Markdown when markdown is set. A press on a button keeps
// the focus in the edit, so the title's blur does not save it first in browsers that do not focus a clicked button.
defineProps({
  /** What the notice is about, which starts its title: a ticket's or a sprint's code, or words such as "This comment" or "The sidebar". */
  code: { type: String, required: true },
  /** `changed` when the file changed on disk, `conflict` when the save was refused, `deleted` when the file is gone; any other state shows nothing. */
  state: { type: String, required: true },
  /** The version on disk. */
  theirs: { type: String, default: '' },
  /** Whether the version on disk is Markdown text, shown rendered. */
  markdown: { type: Boolean, default: false },
  /** The project-relative path of the file on disk, which its links resolve against. */
  path: { type: String, default: '' },
  /** Whether the notice sits inside the editor's frame, with no margin around it. */
  inset: { type: Boolean, default: false },
  /** Whether Keep mine is off, as while the edit's image is still being sent. */
  keepDisabled: { type: Boolean, default: false },
});

/**
 * The events the notice emits: `keep` and `take` pick a side of the conflict, `copy` copies the edit, `reload`
 * takes the version on disk, and `discard` drops the edit of a file that is gone.
 *
 * @type {{(e: 'keep'): void, (e: 'take'): void, (e: 'copy'): void, (e: 'reload'): void, (e: 'discard'): void}}
 */
const emit = defineEmits(['keep', 'take', 'copy', 'reload', 'discard']);

const { isOn: isShowing, toggle } = useToggle();
</script>

<template>
  <Banner
    v-if="state === 'changed'"
    :class="['conflict-notice', { 'conflict-notice-inset': inset }]"
    :inset="inset"
    :location="inset ? 'bottom' : 'top'"
    :title="`${code} changed on disk`"
    color="warning"
    role="status"
  >
    <template #icon>
      <IconRefreshCw size="large" />
    </template>
    <Flex direction="column" gap="small">
      <Sheet v-if="isShowing" class="conflict-notice-disk" color="warning" rounded="small" variant="soft">
        <Markdown v-if="markdown" :path="path" :source="theirs" captions mentions />
        <template v-else>
          The title on disk is <strong>{{ theirs }}</strong>.
        </template>
      </Sheet>
      <Flex gap="small" justify="end" wrap>
        <Button
          :aria-expanded="isShowing"
          color="warning"
          size="x-small"
          variant="soft"
          @click="toggle"
          @mousedown.prevent
        >
          {{ isShowing ? 'Hide changes' : 'Show changes' }}
        </Button>
        <Button color="warning" size="x-small" variant="soft" @click="emit('reload')" @mousedown.prevent>Reload</Button>
      </Flex>
    </Flex>
  </Banner>
  <Banner
    v-else-if="state === 'conflict' || state === 'deleted'"
    :class="['conflict-notice', { 'conflict-notice-inset': inset }]"
    :inset="inset"
    :location="inset ? 'bottom' : 'top'"
    :title="state === 'deleted' ? `${code} was deleted on disk` : `${code} changed since you started editing`"
    color="error"
    role="alert"
  >
    <template #icon>
      <IconTriangleAlert size="large" />
    </template>
    <Flex gap="small" justify="end" wrap>
      <Button color="error" size="x-small" variant="soft" @click="emit('copy')" @mousedown.prevent>Copy mine</Button>
      <Button
        v-if="state === 'deleted'"
        color="error"
        size="x-small"
        variant="soft"
        @click="emit('discard')"
        @mousedown.prevent
      >
        Discard mine
      </Button>
      <Button v-else color="error" size="x-small" variant="soft" @click="emit('take')" @mousedown.prevent>
        Take theirs
      </Button>
      <Button
        :disabled="keepDisabled"
        color="error"
        size="x-small"
        variant="soft"
        @click="emit('keep')"
        @mousedown.prevent
      >
        Keep mine
      </Button>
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
/* A wide line scrolls inside this box, so it never widens the notice past what holds it */
.conflict-notice-disk {
  contain: inline-size;
  padding: 8px 10px;
  max-height: 220px;
  overflow-y: auto;
}
</style>
