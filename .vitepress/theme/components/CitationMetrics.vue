<script setup lang="ts">
import { PUBLICATION_METRICS } from '../data/publications'

const metrics = [
  { value: PUBLICATION_METRICS.totalCitations, label: 'Total Citations' },
  { value: PUBLICATION_METRICS.hIndex, label: 'h-index' },
  { value: PUBLICATION_METRICS.i10Index, label: 'i10-index' },
]

const SCHOLAR_URL = PUBLICATION_METRICS.scholarProfileUrl || 'https://scholar.google.com/citations?user=yMHoydQAAAAJ&hl=en'
</script>

<template>
  <div class="metrics-banner" role="region" aria-label="Citation metrics">
    <div
      v-for="metric in metrics"
      :key="metric.label"
      class="metric-item"
    >
      <span class="metric-value">{{ metric.value }}</span>
      <span class="metric-label">{{ metric.label }}</span>
    </div>
    <a
      :href="SCHOLAR_URL"
      target="_blank"
      rel="noopener noreferrer"
      class="metric-scholar-link"
      aria-label="View full Google Scholar profile"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 24a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm0-24L0 9.5l4.828 3.38a7 7 0 0 1 14.344 0L24 9.5 12 0z"/>
      </svg>
      Google Scholar
    </a>
  </div>
</template>

<style scoped>
.metrics-banner {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 32px;
  background: var(--vp-c-bg-soft);
}

.metric-item {
  flex: 1;
  min-width: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 18px 16px;
  border-right: 1px solid var(--vp-c-divider);
  gap: 4px;
}

.metric-item:last-of-type {
  border-right: 1px solid var(--vp-c-divider);
}

.metric-value {
  font-size: 1.9rem;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  line-height: 1;
  font-family: var(--font-serif);
}

.metric-label {
  font-size: 0.76rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-2);
  font-weight: 500;
}

.metric-scholar-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 18px 20px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: none;
  background: var(--vp-c-brand-soft);
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
}

.metric-scholar-link:hover {
  background: var(--vp-c-default-soft);
}
</style>
