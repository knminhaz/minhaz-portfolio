<script setup lang="ts">
import { PUBLICATION_METRICS } from '../data/publications'

const syncedLabel = PUBLICATION_METRICS.lastSyncedAt
  ? new Date(PUBLICATION_METRICS.lastSyncedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
  : ''

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`
const { journalCount, preprintCount, firstAuthorCitations, firstAuthorCitationShare } = PUBLICATION_METRICS

const tiles = [
  { label: 'Publications', value: PUBLICATION_METRICS.total, note: [plural(journalCount, 'journal article'), preprintCount ? plural(preprintCount, 'preprint') : ''].filter(Boolean).join(', ') },
  { label: 'First-author', value: PUBLICATION_METRICS.firstAuthorCount, note: firstAuthorCitationShare === null ? 'papers led' : `${plural(firstAuthorCitations, 'citation')}, ${firstAuthorCitationShare}% of total` },
  { label: 'Citations', value: PUBLICATION_METRICS.totalCitations, note: 'Google Scholar' },
  { label: 'h-index', value: PUBLICATION_METRICS.hIndex, note: 'Google Scholar' },
  { label: 'i10-index', value: PUBLICATION_METRICS.i10Index, note: 'papers with 10+ citations' },
].filter((tile) => tile.value !== null && tile.value !== undefined)
</script>

<template>
  <div class="stat-block">
    <dl class="stat-tiles" aria-label="Publication record">
      <div v-for="tile in tiles" :key="tile.label" class="stat-tile">
        <dt>{{ tile.label }}</dt>
        <dd>
          <span class="stat-value">{{ tile.value }}</span>
          <span class="stat-note">{{ tile.note }}</span>
        </dd>
      </div>
    </dl>
    <p class="stat-source muted small">
      Citation figures from
      <a v-if="PUBLICATION_METRICS.scholarProfileUrl" :href="PUBLICATION_METRICS.scholarProfileUrl" target="_blank" rel="noopener">Google Scholar</a>
      <template v-else>Google Scholar</template><template v-if="syncedLabel">, updated {{ syncedLabel }}</template>.
    </p>
  </div>
</template>
