<script setup lang="ts">
import { computed, ref } from 'vue'
import { PUBLICATIONS, PUBLICATION_METRICS } from '../data/publications'

const currentFilter = ref<'all' | 'journal' | 'preprint'>('all')
const currentSort = ref<'year' | 'citations'>('year')
const abstracts = ref<Record<string, { open: boolean; text: string | null; loading: boolean; error: boolean }>>({})

const displayed = computed(() => {
  const list = currentFilter.value === 'all'
    ? [...PUBLICATIONS]
    : PUBLICATIONS.filter((publication) => publication.category === currentFilter.value)

  return list.sort((left, right) =>
    currentSort.value === 'citations'
      ? right.citations - left.citations
      : right.year - left.year || right.citations - left.citations
  )
})

const counts = {
  all: PUBLICATION_METRICS.total,
  journal: PUBLICATION_METRICS.journalCount,
  preprint: PUBLICATION_METRICS.preprintCount,
}

function getState(doi: string) {
  if (!abstracts.value[doi]) {
    abstracts.value[doi] = { open: false, text: null, loading: false, error: false }
  }

  return abstracts.value[doi]
}

async function toggleAbstract(doi: string) {
  const state = getState(doi)
  state.open = !state.open

  if (!state.open || state.text !== null || state.loading) return

  state.loading = true
  state.error = false

  try {
    const response = await fetch(`https://api.crossref.org/works/${doi}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const data = await response.json()
    let abstract = data.message?.abstract ?? ''
    abstract = abstract.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    state.text = abstract || null
    state.error = !abstract
  } catch {
    state.error = true
  } finally {
    state.loading = false
  }
}

const REQUEST_EMAIL = 'p129271@siswa.ukm.edu.my'
const LABELS = {
  journal: 'Journal Article',
  preprint: 'Preprint',
}

function mailto(title: string) {
  return `mailto:${REQUEST_EMAIL}?subject=${encodeURIComponent(`Full Text Request: ${title}`)}`
}
</script>

<template>
  <div class="pub-controls">
    <div class="pub-filters" role="group" aria-label="Filter publications by type">
      <button
        v-for="category in ['all', 'journal', 'preprint']"
        :key="category"
        class="pub-filter-btn"
        :class="{ active: currentFilter === category }"
        @click="currentFilter = category"
      >
        {{ category === 'all' ? 'All' : LABELS[category as 'journal' | 'preprint'] }}
        <span class="filter-count">{{ counts[category as keyof typeof counts] }}</span>
      </button>
    </div>

    <div class="pub-sort">
      <label for="pub-sort-sel">Sort by</label>
      <select id="pub-sort-sel" v-model="currentSort">
        <option value="year">Date (newest)</option>
        <option value="citations">Citations (highest)</option>
      </select>
    </div>
  </div>

  <ul class="pub-list">
    <li
      v-for="publication in displayed"
      :key="publication.doi"
      class="pub-item"
      :class="{ 'pub-item--highlight': publication.highlight }"
    >
      <div class="pub-meta-row">
        <span class="pub-badge" :class="publication.category">{{ LABELS[publication.category] }}</span>
        <span class="pub-year">{{ publication.year }}</span>
        <span v-if="publication.citations > 0" class="pub-citations">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
          </svg>
          {{ publication.citations }} citation{{ publication.citations !== 1 ? 's' : '' }}
        </span>
      </div>

      <h3 class="pub-title">
        <a :href="publication.doiUrl" target="_blank" rel="noopener noreferrer">{{ publication.title }}</a>
      </h3>

      <p class="pub-authors">{{ publication.authors }}</p>
      <p class="pub-venue"><em>{{ publication.venue }}</em></p>

      <div class="pub-actions">
        <button
          class="pub-action-btn"
          :class="{ active: getState(publication.doi).open }"
          :aria-expanded="String(getState(publication.doi).open)"
          @click="toggleAbstract(publication.doi)"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          {{ getState(publication.doi).open ? 'Hide Abstract' : 'Abstract' }}
        </button>

        <a :href="publication.publisherUrl" target="_blank" rel="noopener noreferrer" class="pub-action-btn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          Publisher Page
        </a>

        <a :href="publication.doiUrl" target="_blank" rel="noopener noreferrer" class="pub-action-btn">
          DOI ->
        </a>

        <a :href="mailto(publication.title)" class="pub-action-btn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            <polyline points="22,6 12,13 2,6"/>
          </svg>
          Request Full Text
        </a>
      </div>

      <Transition name="abstract-slide">
        <div v-if="getState(publication.doi).open" class="pub-abstract">
          <p v-if="getState(publication.doi).loading" class="pub-abstract-status">
            Fetching abstract from Crossref...
          </p>
          <p v-else-if="getState(publication.doi).error" class="pub-abstract-status pub-abstract-error">
            Abstract not indexed in Crossref.
            <a :href="publication.publisherUrl" target="_blank" rel="noopener">View on publisher site</a>
            or
            <a :href="mailto(publication.title)">request the full text</a>.
          </p>
          <p v-else class="pub-abstract-text">{{ getState(publication.doi).text }}</p>
        </div>
      </Transition>
    </li>
  </ul>

  <p v-if="displayed.length === 0" class="pub-empty">
    No publications match the current filter.
  </p>
</template>

<style scoped>
.pub-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 28px;
}

.pub-filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.pub-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  font-family: var(--vp-font-family-base);
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}

.pub-filter-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.pub-filter-btn.active {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.filter-count {
  display: inline-block;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  border-radius: 10px;
  font-size: 0.75rem;
  padding: 0 7px;
  line-height: 1.6;
  transition: background 0.15s, color 0.15s;
}

.pub-filter-btn.active .filter-count {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.pub-sort {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}

.pub-sort select {
  padding: 5px 28px 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.85rem;
  font-family: var(--vp-font-family-base);
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='gray' stroke-width='2'%3e%3cpolyline points='6 9 12 15 18 9'/%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 8px center;
  background-size: 14px;
}

.pub-sort select:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
}

.pub-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.pub-item {
  padding: 22px 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.pub-item:first-child {
  padding-top: 4px;
}

.pub-item--highlight {
  border-left: 3px solid var(--accent-gold, #b98b2e);
  padding-left: 16px;
}

.pub-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 7px;
}

.pub-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
}

.pub-badge.journal {
  border-color: transparent;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.pub-badge.preprint {
  border-color: transparent;
  background: rgba(227, 162, 26, 0.14);
  color: var(--accent-gold, #e3a21a);
}

.pub-year {
  font-family: var(--vp-font-family-mono);
  font-size: 0.82rem;
  color: var(--vp-c-text-2);
}

.pub-citations {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
  margin-left: auto;
}

.pub-title {
  margin: 0 0 5px;
  font-size: 1.02rem;
  font-weight: 600;
  line-height: 1.45;
  border: none;
  padding: 0;
}

.pub-title a {
  color: var(--vp-c-text-1);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: color 0.15s, border-color 0.15s;
}

.pub-title a:hover {
  color: var(--vp-c-brand-1);
  border-bottom-color: var(--vp-c-brand-1);
}

.pub-authors {
  margin: 0;
  font-size: 0.88rem;
  color: var(--vp-c-text-2);
  line-height: 1.5;
}

.pub-venue {
  margin: 2px 0 10px;
  font-size: 0.86rem;
  color: var(--vp-c-text-2);
}

.pub-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 10px;
}

.pub-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 5px;
  border: 1px solid var(--vp-c-divider);
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 0.8rem;
  font-family: var(--vp-font-family-base);
  cursor: pointer;
  text-decoration: none;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}

.pub-action-btn:hover,
.pub-action-btn.active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.pub-abstract {
  margin-top: 14px;
  padding: 14px 16px;
  border-radius: 6px;
  background: var(--vp-c-default-soft);
  border-left: 3px solid var(--vp-c-brand-soft);
  font-size: 0.88rem;
  line-height: 1.72;
  color: var(--vp-c-text-1);
  overflow: hidden;
}

.pub-abstract-status {
  margin: 0;
  color: var(--vp-c-text-2);
}

.pub-abstract-error a {
  color: var(--vp-c-brand-1);
}

.pub-abstract-text {
  margin: 0;
}

.abstract-slide-enter-active,
.abstract-slide-leave-active {
  transition: opacity 0.22s ease, max-height 0.3s ease;
  max-height: 600px;
}

.abstract-slide-enter-from,
.abstract-slide-leave-to {
  opacity: 0;
  max-height: 0;
}

.pub-empty {
  text-align: center;
  color: var(--vp-c-text-2);
  padding: 32px 0;
  font-size: 0.9rem;
}
</style>
