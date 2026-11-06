<script setup>
import Button from '@/components/controls/Button.vue';
import Markdown from '@/components/document/Markdown.vue';
import IconRefreshCw from '@/components/icons/IconRefreshCw.vue';
import IconTriangleAlert from '@/components/icons/IconTriangleAlert.vue';
import { useToggle } from '@/composables/useToggle.js';

// The notice over an open edit (inset when it sits inside the editor's frame): the file changed on disk meanwhile (changed), or the save was refused because it
// did (conflict). theirs is the version on disk, shown as Markdown when markdown is set. A press on a button keeps
// the focus in the edit, so the title's blur does not save it first in browsers that do not focus a clicked button.
defineProps({
  code: { type: String, required: true },
  state: { type: String, required: true },
  theirs: { type: String, default: '' },
  markdown: { type: Boolean, default: false },
  inset: { type: Boolean, default: false },
});
const emit = defineEmits(['keep', 'take', 'copy', 'reload']);

const { isOn: isShowing, toggle } = useToggle();
</script>

<template>
  <div v-if="state === 'changed'" class="dk-notice" :class="{ inset }">
    <div class="callout warning dk-note-callout" role="status">
      <IconRefreshCw class="conflict-notice-icon" />
      <span class="callout-title">{{ code }} changed on disk</span>
      <span v-if="isShowing" class="callout-body dk-disk">
        <Markdown v-if="markdown" :source="theirs" />
        <template v-else>
          The title on disk is <b>{{ theirs }}</b
          >.
        </template>
      </span>
      <span class="callout-actions">
        <Button variant="outline" size="x-small" :aria-expanded="isShowing" @mousedown.prevent @click="toggle">
          {{ isShowing ? 'Hide changes' : 'Show changes' }}
        </Button>
        <Button variant="outline" size="x-small" @mousedown.prevent @click="emit('reload')">Reload</Button>
      </span>
    </div>
  </div>
  <div v-else-if="state === 'conflict'" class="dk-notice" :class="{ inset }">
    <div class="callout error dk-note-callout" role="alert">
      <IconTriangleAlert class="conflict-notice-icon" />
      <span class="callout-title">{{ code }} changed since you started editing</span>
      <span class="callout-actions">
        <Button variant="outline" size="x-small" @mousedown.prevent @click="emit('copy')">Copy mine</Button>
        <Button variant="outline" size="x-small" @mousedown.prevent @click="emit('take')">Take theirs</Button>
        <Button variant="outline" size="x-small" @mousedown.prevent @click="emit('keep')">Keep mine</Button>
      </span>
    </div>
  </div>
</template>

<style scoped>
.dk-notice {
  margin: 0 0 10px;
}
/* Inside an editor frame the notice runs edge to edge with a hairline above it */
.dk-notice.inset {
  margin: 0;
  border-top: 1px solid var(--border);
}
.dk-notice.inset .dk-note-callout {
  border-radius: 0;
}
.conflict-notice-icon {
  font-size: 18px;
}
.dk-note-callout {
  font-size: var(--fs-md);
}
.dk-note-callout .callout-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
}
.dk-disk {
  margin-top: 6px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  max-height: 220px;
  overflow-y: auto;
}
</style>
