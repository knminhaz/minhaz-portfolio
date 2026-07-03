<script setup>
import CitationMetrics from '../components/CitationMetrics.vue'
import PublicationList from '../components/PublicationList.vue'
</script>

<template>
  <section id="publications" class="section" aria-label="Publications">
    <div class="section-inner">
      <div class="section-header">
        <span class="section-eyebrow">Peer-reviewed Output</span>
        <div class="section-header-line" />
      </div>

      <h2 class="section-title">Publications</h2>
      <p style="color:var(--text-2);font-size:14px;margin-bottom:28px;line-height:1.7;max-width:600px;">
        Click <strong style="color:var(--text-1)">Abstract</strong> on any entry to fetch the full abstract
        live from Crossref. Filter by type, sort by year or citations.
      </p>

      <CitationMetrics />
      <PublicationList />

      <p style="font-size:12px;color:var(--text-3);margin-top:24px;border-top:1px solid var(--border);padding-top:16px;">
        Citation counts from
        <a href="https://scholar.google.com/citations?hl=en&user=yMHoydQAAAAJ"
           target="_blank" rel="noopener" style="color:var(--brand-blue);">Google Scholar</a>.
        Request full text: <a href="mailto:p129271@siswa.ukm.edu.my" style="color:var(--brand-blue);">p129271@siswa.ukm.edu.my</a>
      </p>
    </div>
  </section>
</template>
