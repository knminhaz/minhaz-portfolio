<script setup lang="ts">
import CitationMetrics from '../components/CitationMetrics.vue'
import PublicationList from '../components/PublicationList.vue'
</script>

<template>
  <section id="publications" class="section" aria-labelledby="publications-title">
    <header class="section-head">
      <h2 id="publications-title" tabindex="-1">Publications</h2>
      <p class="section-lede">
        Peer-reviewed articles in materials science, photovoltaics and computational photonics.
        Abstracts load from Crossref; every entry links to its DOI and can be exported as BibTeX.
      </p>
    </header>
    <CitationMetrics />
    <PublicationList />
  </section>
</template>
