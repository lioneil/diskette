<script setup>
import { useTemplateRef } from 'vue'
import IconChevronDown from '@/components/icons/IconChevronDown.vue'
import IconExternalLink from '@/components/icons/IconExternalLink.vue'
import IconInfo from '@/components/icons/IconInfo.vue'
import Markdown from './Markdown.vue'
import CopyButton from '@/components/controls/CopyButton.vue'
import { useDocumentFile } from '@/composables/useDocumentFile.js'

// One document of a ticket, as a Gesso accordion read as a file row. It is collapsed until opened,
// and fetches the file the first time.
const props = defineProps({
  doc: { type: Object, required: true },
  root: { type: String, default: '' },
  // True when the route names this document, which opens it and scrolls it into view.
  target: { type: Boolean, default: false },
})

const el = useTemplateRef('el')
const { text, failure, loading, fileName, kind, icon, fileUrl, copyPath, onToggle } = useDocumentFile(
  () => props.doc,
  el,
  () => props.target,
)
</script>

<template>
  <details ref="el" class="accordion" :data-kind="doc.kind" @toggle="onToggle">
    <summary>
      <component :is="icon" />{{ kind }}<span class="fn">{{ fileName }}</span>
      <CopyButton
        class="xs dk-doc-copy"
        :aria-label="`Copy the path of ${fileName}`"
        title="Copy path"
        :copy="copyPath"
      />
      <IconChevronDown />
    </summary>
    <div class="acc-body">
      <div class="dk-doc-body">
        <div v-if="loading" class="sk" aria-label="Loading the document">
          <div class="skeleton"></div>
          <div class="skeleton" style="width: 92%"></div>
          <div class="skeleton" style="width: 70%"></div>
        </div>
        <p v-else-if="failure" class="info-note warning" role="alert">
          <IconInfo /><span>{{ failure.message }} {{ failure.hint }}</span>
        </p>
        <template v-else-if="text !== null">
          <Markdown v-if="text.trim()" :source="text" :path="doc.path" :root="root" />
          <div v-else class="dk-md dk-empty">This file is empty.</div>
          <div class="dk-doc-foot">
            <a class="btn link sm" :href="fileUrl" target="_blank" rel="noopener">Open file <IconExternalLink /></a>
          </div>
        </template>
      </div>
    </div>
  </details>
</template>
