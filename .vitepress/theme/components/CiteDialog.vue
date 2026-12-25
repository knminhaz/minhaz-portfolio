<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { PublicationRecord } from '../data/publications'
import { copyText } from '../utils/clipboard'
import { formatChem } from '../utils/chem'
// @ts-ignore
import { CITATION_STYLES, formatCitation } from '../../../lib/academic-data/citation.mjs'

const props = defineProps<{ publication: PublicationRecord | null }>()
const emit = defineEmits<{ close: [] }>()

type Style = 'apa' | 'ieee' | 'bibtex'
const styles = CITATION_STYLES as { id: Style; label: string }[]
const style = ref<Style>('apa')
const status = ref('')
const failed = ref(false)
const dialog = ref<HTMLDialogElement | null>(null)
const copyButton = ref<HTMLButtonElement | null>(null)
let returnFocus: HTMLElement | null = null
let statusTimer = 0

const plain = computed(() => (props.publication ? formatCitation(props.publication, style.value) : ''))
const html = computed(() => (props.publication ? formatCitation(props.publication, style.value, { html: true }) : ''))

watch(() => props.publication, async (publication) => {
  const element = dialog.value
  if (!element) return
  if (publication && !element.open) {
    returnFocus = document.activeElement as HTMLElement | null
    status.value = ''
    failed.value = false
    element.showModal()
    await nextTick()
    copyButton.value?.focus()
  } else if (!publication && element.open) {
    element.close()
  }
})

watch(style, () => { status.value = ''; failed.value = false })

async function copy() {
  const label = styles.find((entry) => entry.id === style.value)?.label ?? ''
  const ok = await copyText(plain.value)
  failed.value = !ok
  status.value = ok ? `${label} citation copied.` : 'Copy is blocked in this browser. Select the text above and copy it manually.'
  window.clearTimeout(statusTimer)
  if (ok) statusTimer = window.setTimeout(() => { status.value = '' }, 2600)
}

function onTabKeydown(event: KeyboardEvent, index: number) {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  event.preventDefault()
  const next = (index + step + styles.length) % styles.length
  style.value = styles[next].id
  document.getElementById(`cite-tab-${styles[next].id}`)?.focus()
}

function onClose() {
  emit('close')
  returnFocus?.focus?.({ preventScroll: true })
}

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) dialog.value?.close()
}

function selectAll(event: Event) {
  const selection = window.getSelection()
  const range = document.createRange()
  range.selectNodeContents(event.currentTarget as Node)
  selection?.removeAllRanges()
  selection?.addRange(range)
}
</script>

<template>
  <dialog ref="dialog" class="modal cite-dialog" aria-labelledby="cite-title" @close="onClose" @click="onBackdropClick">
    <div v-if="publication" class="cite-box">
      <header class="cite-head">
        <div>
          <h2 id="cite-title">Cite this article</h2>
          <p class="cite-paper" v-html="formatChem(publication.title)" />
        </div>
        <button type="button" class="icon-button" aria-label="Close" @click="dialog?.close()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div class="cite-tabs" role="tablist" aria-label="Citation style">
        <button
          v-for="(entry, index) in styles"
          :id="`cite-tab-${entry.id}`"
          :key="entry.id"
          type="button"
          role="tab"
          :aria-selected="style === entry.id"
          aria-controls="cite-panel"
          :tabindex="style === entry.id ? 0 : -1"
          :class="{ active: style === entry.id }"
          @click="style = entry.id"
          @keydown="onTabKeydown($event, index)"
        >{{ entry.label }}</button>
      </div>

      <div id="cite-panel" role="tabpanel" :aria-labelledby="`cite-tab-${style}`" class="cite-panel">
        <pre v-if="style === 'bibtex'" class="cite-text cite-code" tabindex="0" @dblclick="selectAll">{{ plain }}</pre>
        <p v-else class="cite-text" tabindex="0" @dblclick="selectAll" v-html="html" />
      </div>

      <footer class="cite-foot">
        <p class="cite-status" :class="{ error: failed }" role="status" aria-live="polite">{{ status }}</p>
        <button ref="copyButton" type="button" class="button" @click="copy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" /></svg>
          Copy {{ styles.find((entry) => entry.id === style)?.label }}
        </button>
      </footer>
      <p class="cite-note muted small">Generated from the portfolio record. Check the author list against the publisher's page before submitting.</p>
    </div>
  </dialog>
</template>
