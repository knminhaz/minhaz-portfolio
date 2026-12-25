<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NAV_ITEMS } from '../data/navigation'
import { PUBLICATIONS } from '../data/publications'
import { RESEARCH_PROJECTS } from '../data/research'
import { useQuickSearch } from '../composables/useQuickSearch'
import { scrollToSection, type SectionId } from '../utils/sectionNavigation'
import { SHOW_PUBLICATION_EVENT, SHOW_RESEARCH_EVENT } from '../utils/motion'
import { formatChem } from '../utils/chem'
// @ts-ignore
import { buildSearchIndex, searchIndex } from '../../../lib/academic-data/search.mjs'

type Entry = { id: string; kind: 'section' | 'research' | 'publication'; title: string; subtitle: string; target: { type: string; id?: string; slug?: string } }

const SECTION_KEYWORDS: Record<SectionId, string> = {
  home: 'about biography contact email news thesis profile',
  research: 'themes projects methods questions',
  publications: 'papers articles journals bibtex citations scholar',
  cv: 'curriculum vitae resume education experience awards funding download pdf',
}

const index: Entry[] = buildSearchIndex({
  sections: NAV_ITEMS.map((item) => ({ id: item.id, label: item.label, keywords: SECTION_KEYWORDS[item.id] })),
  research: RESEARCH_PROJECTS,
  publications: PUBLICATIONS,
})

const KIND_LABELS = { section: 'Sections', research: 'Research themes', publication: 'Publications' }

const { isOpen, open, close } = useQuickSearch()
const dialog = ref<HTMLDialogElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const query = ref('')
const active = ref(0)
let returnFocus: HTMLElement | null = null

const results = computed<Entry[]>(() => searchIndex(index, query.value, { limit: 10 }))
const grouped = computed(() => {
  const groups: { kind: Entry['kind']; label: string; items: { entry: Entry; position: number }[] }[] = []
  results.value.forEach((entry, position) => {
    let group = groups.find((candidate) => candidate.kind === entry.kind)
    if (!group) groups.push((group = { kind: entry.kind, label: KIND_LABELS[entry.kind], items: [] }))
    group.items.push({ entry, position })
  })
  return groups
})

watch(query, () => { active.value = 0 })

watch(isOpen, async (value) => {
  const element = dialog.value
  if (!element) return
  if (value && !element.open) {
    returnFocus = document.activeElement as HTMLElement | null
    query.value = ''
    element.showModal()
    await nextTick()
    input.value?.focus()
  } else if (!value && element.open) {
    element.close()
  }
})

function onClose() {
  close()
  returnFocus?.focus?.({ preventScroll: true })
}

function move(step: number) {
  if (!results.value.length) return
  active.value = (active.value + step + results.value.length) % results.value.length
  document.getElementById(`qs-option-${active.value}`)?.scrollIntoView({ block: 'nearest' })
}

function choose(entry: Entry | undefined) {
  if (!entry) return
  returnFocus = null
  close()
  // Wait for the dialog to close so focus and scrolling land on the page.
  window.requestAnimationFrame(() => {
    if (entry.target.type === 'section') scrollToSection(entry.target.id as SectionId)
    else if (entry.target.type === 'research') window.dispatchEvent(new CustomEvent(SHOW_RESEARCH_EVENT, { detail: entry.target.id }))
    else window.dispatchEvent(new CustomEvent(SHOW_PUBLICATION_EVENT, { detail: entry.target.slug }))
  })
}

function onInputKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') { event.preventDefault(); move(1) }
  else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1) }
  else if (event.key === 'Enter') { event.preventDefault(); choose(results.value[active.value]) }
}

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialog.value) close()
}

function isTyping(target: EventTarget | null) {
  const element = target as HTMLElement | null
  return Boolean(element && (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName)))
}

function onGlobalKeydown(event: KeyboardEvent) {
  if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    isOpen.value ? close() : open()
  } else if (event.key === '/' && !isOpen.value && !isTyping(event.target)) {
    event.preventDefault()
    open()
  }
}

onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <dialog ref="dialog" class="modal quick-search" aria-label="Search the site" @close="onClose" @click="onBackdropClick">
    <div class="quick-search-box">
      <div class="quick-search-field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
        <input
          ref="input"
          v-model="query"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="qs-results"
          :aria-activedescendant="results.length ? `qs-option-${active}` : undefined"
          placeholder="Search papers, research themes and sections"
          autocomplete="off"
          spellcheck="false"
          @keydown="onInputKeydown"
        />
        <kbd>Esc</kbd>
      </div>

      <div id="qs-results" class="quick-search-results" role="listbox" aria-label="Results">
        <template v-for="group in grouped" :key="group.kind">
          <p class="quick-search-group" role="presentation">{{ group.label }}</p>
          <div
            v-for="{ entry, position } in group.items"
            :id="`qs-option-${position}`"
            :key="entry.id"
            role="option"
            class="quick-search-option"
            :class="{ active: position === active }"
            :aria-selected="position === active"
            @mousemove="active = position"
            @click="choose(entry)"
          >
            <span class="quick-search-title" v-html="formatChem(entry.title)" />
            <span class="quick-search-subtitle">{{ entry.subtitle }}</span>
          </div>
        </template>
        <p v-if="!results.length" class="quick-search-empty">No matches for “{{ query }}”.</p>
      </div>

      <p class="quick-search-hint" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>/</kbd> or <kbd>Ctrl K</kbd> to search</p>
    </div>
  </dialog>
</template>
