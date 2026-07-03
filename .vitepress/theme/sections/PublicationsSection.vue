<script setup lang="ts">
import CitationMetrics from '../components/CitationMetrics.vue'
import PublicationList from '../components/PublicationList.vue'
import { PUBLICATION_SPOTLIGHTS, PUBLICATION_METRICS } from '../data/publications'

const scholarTimestamp = PUBLICATION_METRICS.lastSyncedAt
  ? new Date(PUBLICATION_METRICS.lastSyncedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  : 'local dataset'
</script>

<template>
  <section id="publications" class="section" aria-label="Publications">
    <div class="section-inner">
      <div class="section-header">
        <span class="section-eyebrow">Peer-Reviewed Output</span>
        <div class="section-header-line" />
      </div>

      <h2 class="section-title">Publications</h2>
      <p class="section-copy">
        The list below is built from <code>CV_2026.tex</code>, publication overrides, and the
        local Scholar snapshot. Open abstracts on demand, sort by date or citations, and copy a
        BibTeX-ready reference when needed.
      </p>

      <div class="pub-spotlights">
        <article v-if="PUBLICATION_SPOTLIGHTS.latest" class="pub-spotlight-card">
          <div class="pub-spotlight-label">Latest paper</div>
          <h3>{{ PUBLICATION_SPOTLIGHTS.latest.title }}</h3>
          <p>{{ PUBLICATION_SPOTLIGHTS.latest.summary }}</p>
        </article>
        <article v-if="PUBLICATION_SPOTLIGHTS.mostCited" class="pub-spotlight-card">
          <div class="pub-spotlight-label">Most cited</div>
          <h3>{{ PUBLICATION_SPOTLIGHTS.mostCited.title }}</h3>
          <p>{{ PUBLICATION_SPOTLIGHTS.mostCited.citations }} citations | {{ PUBLICATION_SPOTLIGHTS.mostCited.venue }}</p>
        </article>
      </div>

      <CitationMetrics />
      <PublicationList />

      <p class="pub-footnote">
        Citation source: {{ PUBLICATION_METRICS.scholarSource }} |
        Last synced: {{ scholarTimestamp }} |
        Request full text:
        <a href="mailto:p129271@siswa.ukm.edu.my">p129271@siswa.ukm.edu.my</a>
      </p>
    </div>
  </section>
</template>
