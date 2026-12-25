<script setup lang="ts">
import CitationMetrics from '../components/CitationMetrics.vue'
import PublicationList from '../components/PublicationList.vue'
</script>

<template>
  <section id="publications" class="section" aria-labelledby="publications-title">
    <header class="section-head">
      <p class="eyebrow">Publications</p>
      <h2 id="publications-title" tabindex="-1">Articles and preprints</h2>
      <p class="section-lede">
        Journal articles in materials science, photovoltaics and computational photonics.
        Preprints are labelled and have not been peer reviewed.
        Abstracts load from Crossref; every entry links to its DOI and can be cited in APA, IEEE or BibTeX.
      </p>
    </header>
    <CitationMetrics />
    <PublicationList />
  </section>
</template>
