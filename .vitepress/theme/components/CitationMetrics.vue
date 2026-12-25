<script setup lang="ts">
import CitationChart from './CitationChart.vue'
import AuthorshipBar from './AuthorshipBar.vue'
import { PUBLICATION_METRICS } from '../data/publications'
import { BIBTEX_HREF } from '../data/profile'

const metrics = [
  { value: PUBLICATION_METRICS.total, label: 'publications' },
  { value: PUBLICATION_METRICS.firstAuthorCount, label: 'first-author' },
  { value: PUBLICATION_METRICS.totalCitations, label: 'citations' },
  { value: PUBLICATION_METRICS.hIndex, label: 'h-index', prefix: true },
  { value: PUBLICATION_METRICS.i10Index, label: 'i10-index', prefix: true },
].filter((metric) => metric.value !== null && metric.value !== undefined)

const syncedLabel = PUBLICATION_METRICS.lastSyncedAt
  ? new Date(PUBLICATION_METRICS.lastSyncedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  : ''
const series = PUBLICATION_METRICS.citationsPerYear ?? []
const growth = PUBLICATION_METRICS.citationGrowth
</script>

<template>
  <div class="metrics" aria-label="Publication metrics">
    <p class="metrics-line">
      <template v-for="(metric, index) in metrics" :key="metric.label">
        <span class="metric">
          <template v-if="metric.prefix">{{ metric.label }} <strong>{{ metric.value }}</strong></template>
          <template v-else><strong>{{ metric.value }}</strong> {{ metric.label }}</template>
        </span>
        <span v-if="index < metrics.length - 1" class="sep" aria-hidden="true">·</span>
      </template>
    </p>
    <AuthorshipBar :positions="PUBLICATION_METRICS.positions" />
    <CitationChart v-if="series.length" :series="series" />
    <p v-if="growth" class="metrics-growth">
      <strong>{{ growth.citations }}</strong> citations in {{ growth.year }}<template v-if="growth.partial"> so far</template>, up {{ growth.percent }}% from {{ growth.previous }} in {{ growth.year - 1 }}.
    </p>
    <p class="metrics-source muted small">
      Citation metrics from
      <a v-if="PUBLICATION_METRICS.scholarProfileUrl" :href="PUBLICATION_METRICS.scholarProfileUrl" target="_blank" rel="noopener">Google Scholar</a>
      <template v-else>Google Scholar</template><template v-if="syncedLabel">, updated {{ syncedLabel }}</template>.
      <a class="metrics-download" :href="BIBTEX_HREF" download>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14" /></svg>
        Download all as BibTeX
      </a>
    </p>
  </div>
</template>
