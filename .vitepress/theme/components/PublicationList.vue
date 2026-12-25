<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { PUBLICATIONS, PUBLICATION_METRICS, PUBLICATION_TOPICS, type PublicationRecord } from '../data/publications'
import { PROFILE } from '../data/profile'
import { formatChem } from '../utils/chem'
// @ts-ignore
import { buildBibtex, canExportBibtex } from '../../../lib/academic-data/bibtex.mjs'

type Category = 'all' | 'journal' | 'preprint'
type AbstractState = { open: boolean; text: string | null; loading: boolean; error: boolean }

const LABELS: Record<Exclude<Category, 'all'>, string> = { journal: 'Journal articles', preprint: 'Preprints' }

const query = ref('')
const category = ref<Category>('all')
const topic = ref('')
const firstAuthorOnly = ref(false)
const sort = ref<'year' | 'citations'>('year')
const abstracts = reactive<Record<string, AbstractState>>({})
const bibtexStatus = reactive<Record<string, { message: string; fallback: string }>>({})

const categories = computed(() =>
  (['all', 'journal', 'preprint'] as Category[])
    .map((id) => ({
      id,
      label: id === 'all' ? 'All' : LABELS[id],
      count: id === 'all' ? PUBLICATION_METRICS.total : id === 'journal' ? PUBLICATION_METRICS.journalCount : PUBLICATION_METRICS.preprintCount,
    }))
    .filter((entry) => entry.id === 'all' || entry.count > 0),
)

function fold(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

const filtered = computed(() => {
  const terms = fold(query.value).split(/\s+/).filter(Boolean)
  return PUBLICATIONS.filter((publication) => {
    if (category.value !== 'all' && publication.category !== category.value) return false
    if (topic.value && !publication.topics.includes(topic.value)) return false
    if (firstAuthorOnly.value && publication.authorRole !== 'first') return false
    if (!terms.length) return true
    const haystack = fold([publication.title, publication.venue, publication.year, publication.authorsLabel, publication.topics.join(' ')].join(' '))
    return terms.every((term) => haystack.includes(term))
  }).sort((left, right) =>
    sort.value === 'citations'
      ? (right.citations ?? -1) - (left.citations ?? -1) || right.year - left.year
      : right.year - left.year || (right.citations ?? -1) - (left.citations ?? -1),
  )
})

const groups = computed(() => {
  if (sort.value !== 'year') return [{ heading: '', items: filtered.value }]
  const byYear = new Map<number, PublicationRecord[]>()
  for (const publication of filtered.value) {
    byYear.set(publication.year, [...(byYear.get(publication.year) ?? []), publication])
  }
  return [...byYear.entries()].map(([year, items]) => ({ heading: String(year), items }))
})

const isFiltered = computed(() => Boolean(query.value || topic.value || firstAuthorOnly.value || category.value !== 'all'))

function resetFilters() {
  query.value = ''
  topic.value = ''
  firstAuthorOnly.value = false
  category.value = 'all'
}

function abstractState(key: string) {
  abstracts[key] ??= { open: false, text: null, loading: false, error: false }
  return abstracts[key]
}

async function toggleAbstract(publication: PublicationRecord) {
  const state = abstractState(publication.key)
  state.open = !state.open
  if (!state.open || state.text !== null || state.loading) return

  if (publication.abstract) {
    state.text = publication.abstract
    return
  }
  if (!publication.doi) {
    state.error = true
    return
  }

  state.loading = true
  state.error = false
  try {
    const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(publication.doi)}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json()
    const text = String(data.message?.abstract ?? '')
      .replace(/<jats:title>[^<]*<\/jats:title>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    state.text = text || null
    state.error = !text
  } catch {
    state.error = true
  } finally {
    state.loading = false
  }
}

function fullTextMailto(title: string) {
  const email = PROFILE.contact.fullTextRequestEmail
  return email ? `mailto:${email}?subject=${encodeURIComponent(`Full-text request: ${title}`)}` : ''
}

async function copyBibtex(publication: PublicationRecord) {
  const entry = buildBibtex(publication)
  try {
    if (!navigator.clipboard) throw new Error('Clipboard API unavailable')
    await navigator.clipboard.writeText(entry)
    bibtexStatus[publication.key] = { message: 'BibTeX copied to clipboard.', fallback: '' }
    window.setTimeout(() => { delete bibtexStatus[publication.key] }, 2500)
  } catch {
    bibtexStatus[publication.key] = { message: 'Copy failed. Select the entry below and copy it manually.', fallback: entry }
  }
}

function citationLabel(count: number | null) {
  // Zero is stored as a real count (distinct from unknown) but not advertised.
  if (count === null || count === 0) return ''
  return `Cited by ${count}`
}
</script>

<template>
  <div class="pub-toolbar">
    <div class="pub-search">
      <label for="pub-search" class="visually-hidden">Search publications</label>
      <input id="pub-search" v-model="query" type="search" placeholder="Search title, venue, author or topic" autocomplete="off" />
    </div>

    <div class="pub-filters">
      <div v-if="categories.length > 2" class="segmented" role="group" aria-label="Publication type">
        <button
          v-for="entry in categories"
          :key="entry.id"
          type="button"
          :aria-pressed="category === entry.id"
          :class="{ active: category === entry.id }"
          @click="category = entry.id"
        >{{ entry.label }} <span class="count">{{ entry.count }}</span></button>
      </div>

      <label v-if="PUBLICATION_TOPICS.length" class="select">
        <span class="visually-hidden">Filter by topic</span>
        <select v-model="topic">
          <option value="">All topics</option>
          <option v-for="entry in PUBLICATION_TOPICS" :key="entry" :value="entry">{{ entry }}</option>
        </select>
      </label>

      <label class="select">
        <span class="visually-hidden">Sort publications</span>
        <select v-model="sort">
          <option value="year">Newest first</option>
          <option value="citations">Most cited</option>
        </select>
      </label>

      <label class="checkbox">
        <input v-model="firstAuthorOnly" type="checkbox" />
        First-author only
      </label>
    </div>
  </div>

  <p class="pub-count muted small" role="status" aria-live="polite">
    Showing {{ filtered.length }} of {{ PUBLICATIONS.length }} publications<template v-if="isFiltered">
      · <button type="button" class="text-button" @click="resetFilters">Clear filters</button></template>
  </p>

  <div v-for="group in groups" :key="group.heading || 'all'" class="pub-group">
    <h3 v-if="group.heading" class="pub-year">{{ group.heading }}</h3>
    <ol class="pub-list">
      <li v-for="publication in group.items" :id="`pub-${publication.slug}`" :key="publication.key" class="pub">
        <p class="pub-title">
          <a :href="publication.doiUrl || publication.publisherUrl" target="_blank" rel="noopener noreferrer" v-html="formatChem(publication.title)" />
        </p>

        <p class="pub-authors">
          <template v-if="publication.authors.length">
            <template v-for="(author, index) in publication.authors" :key="author + index">
              <strong v-if="publication.selfAuthors.includes(author)">{{ author }}</strong>
              <template v-else>{{ author }}</template>
              <template v-if="index < publication.authors.length - 1">, </template>
            </template>
          </template>
          <span v-else class="muted">Author list unavailable</span>
        </p>

        <p class="pub-venue">
          <em>{{ publication.venue }}</em>, {{ publication.year }}.
          <span v-if="publication.authorRole === 'first'" class="tag">First author</span>
          <span v-if="publication.category === 'preprint'" class="tag">Preprint</span>
          <span v-if="citationLabel(publication.citations)" class="muted">
            <a v-if="publication.scholarUrl" :href="publication.scholarUrl" target="_blank" rel="noopener" class="quiet-link">{{ citationLabel(publication.citations) }}</a>
            <template v-else>{{ citationLabel(publication.citations) }}</template>
          </span>
        </p>

        <p v-if="publication.summary" class="pub-summary" v-html="formatChem(publication.summary)" />

        <p class="pub-links">
          <button
            v-if="publication.doi || publication.abstract"
            type="button"
            class="text-button"
            :aria-expanded="abstractState(publication.key).open"
            :aria-controls="`abstract-${publication.slug}`"
            @click="toggleAbstract(publication)"
          >{{ abstractState(publication.key).open ? 'Hide abstract' : 'Abstract' }}</button>
          <a v-if="publication.doiUrl" :href="publication.doiUrl" target="_blank" rel="noopener noreferrer">DOI</a>
          <a v-if="publication.publisherUrl" :href="publication.publisherUrl" target="_blank" rel="noopener noreferrer">Publisher</a>
          <button v-if="canExportBibtex(publication)" type="button" class="text-button" @click="copyBibtex(publication)">BibTeX</button>
          <a v-if="fullTextMailto(publication.title)" :href="fullTextMailto(publication.title)">Request full text</a>
        </p>

        <div v-if="bibtexStatus[publication.key]" class="pub-status" role="status">
          {{ bibtexStatus[publication.key].message }}
          <textarea
            v-if="bibtexStatus[publication.key].fallback"
            :value="bibtexStatus[publication.key].fallback"
            readonly
            rows="7"
            aria-label="BibTeX entry"
            @focus="($event.target as HTMLTextAreaElement).select()"
          />
        </div>

        <div v-if="abstractState(publication.key).open" :id="`abstract-${publication.slug}`" class="pub-abstract">
          <p v-if="abstractState(publication.key).loading" class="muted">Loading abstract from Crossref…</p>
          <p v-else-if="abstractState(publication.key).error" class="muted">
            The abstract is not indexed by Crossref.
            <a v-if="publication.publisherUrl" :href="publication.publisherUrl" target="_blank" rel="noopener">Read it on the publisher's site</a>.
          </p>
          <p v-else>{{ abstractState(publication.key).text }}</p>
        </div>
      </li>
    </ol>
  </div>

  <p v-if="!filtered.length" class="pub-empty">
    No publications match these filters. <button type="button" class="text-button" @click="resetFilters">Clear filters</button>
  </p>
</template>
