<script setup lang="ts">
import profileImage from '../../../assets/profile.jpg'
import CopyButton from '../components/CopyButton.vue'
import StatTiles from '../components/StatTiles.vue'
import { buildSocialLinks } from '../data/socials'
import { CV_DOCUMENTS, NEWS, PRIMARY_CV, PROFILE } from '../data/profile'
import { PUBLICATION_FEATURED } from '../data/publications'
import { formatChem } from '../utils/chem'
import { SHOW_PUBLICATION_EVENT } from '../utils/motion'
import { pathForSection, scrollToSection } from '../utils/sectionNavigation'

const links = buildSocialLinks([
  ...(PROFILE.contact.email ? [{ label: 'Email', url: `mailto:${PROFILE.contact.email}` }] : []),
  ...PROFILE.links,
])
const secondaryCvs = CV_DOCUMENTS.filter((document) => document !== PRIMARY_CV)
const recentNews = NEWS.slice(0, 5)
const selected = PUBLICATION_FEATURED.slice(0, 3)

function showPublication(event: MouseEvent, slug: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  window.dispatchEvent(new CustomEvent(SHOW_PUBLICATION_EVENT, { detail: slug }))
}
</script>

<template>
  <section id="home" class="section about" aria-labelledby="about-title">
    <div class="about-grid">
      <figure class="about-portrait">
        <img :src="profileImage" :alt="`Portrait of ${PROFILE.name}`" width="240" height="300" loading="eager" decoding="async" />
      </figure>

      <div class="about-body">
        <p class="eyebrow">{{ PROFILE.roleTitle }}<template v-if="PROFILE.affiliation.short"> · {{ PROFILE.affiliation.short }}</template></p>
        <h1 id="about-title" tabindex="-1">{{ PROFILE.name }}</h1>
        <p class="about-role">
          {{ PROFILE.headline }}<br />
          <span class="about-affiliation">
            <template v-if="PROFILE.affiliation.department">{{ PROFILE.affiliation.department }}, </template>
            <a v-if="PROFILE.affiliation.url" :href="PROFILE.affiliation.url" target="_blank" rel="noopener">{{ PROFILE.affiliation.name }}</a>
            <template v-else>{{ PROFILE.affiliation.name }}</template>
          </span>
        </p>

        <p class="about-statement" v-html="formatChem(PROFILE.researchStatement)" />

        <ul v-if="PROFILE.researchAreas.length" class="chip-row" aria-label="Research interests">
          <li v-for="area in PROFILE.researchAreas" :key="area" class="chip">{{ area }}</li>
        </ul>

        <p v-if="PROFILE.availability.show" class="notice">
          <span class="notice-dot" aria-hidden="true" />{{ PROFILE.availability.message }}
        </p>

        <div v-if="PRIMARY_CV" class="about-actions">
          <a class="button" :href="PRIMARY_CV.href" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14" /></svg>
            Download CV (PDF)
          </a>
          <a v-for="document in secondaryCvs" :key="document.id" class="button button-quiet" :href="document.href" target="_blank" rel="noopener">
            {{ document.label }}
          </a>
        </div>

        <ul class="link-row" aria-label="Contact and academic profiles">
          <li v-for="link in links" :key="link.label">
            <a :href="link.url" :target="link.label === 'Email' ? undefined : '_blank'" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="link.path" /></svg>
              {{ link.label === 'Email' ? PROFILE.contact.email : link.label }}
            </a>
            <CopyButton v-if="link.label === 'Email'" :text="PROFILE.contact.email" label="Copy email address" copied-label="Email copied" />
          </li>
        </ul>
      </div>
    </div>

    <StatTiles v-reveal />

    <div v-if="selected.length" v-reveal class="selected">
      <div class="block-head">
        <h2 class="minor-heading">Selected publications</h2>
        <a class="block-link" :href="pathForSection('publications')" @click.prevent="scrollToSection('publications')">All publications →</a>
      </div>
      <ol class="selected-grid">
        <li v-for="publication in selected" :key="publication.slug" class="card selected-card">
          <p class="card-kicker"><em>{{ publication.venue }}</em> · {{ publication.year }}</p>
          <h3 class="card-title">
            <a :href="`#pub-${publication.slug}`" @click="showPublication($event, publication.slug)" v-html="formatChem(publication.title)" />
          </h3>
          <p v-if="publication.summary" class="card-text" v-html="formatChem(publication.summary)" />
          <p class="card-meta">
            <span v-if="publication.authorRole === 'first'" class="tag">First author</span>
            <span v-if="publication.citations" class="meta-item">Cited by {{ publication.citations }}</span>
            <a v-if="publication.doiUrl || publication.publisherUrl" class="meta-link" :href="publication.doiUrl || publication.publisherUrl" target="_blank" rel="noopener noreferrer">
              Read<span class="visually-hidden"> {{ publication.title }} at the publisher</span> ↗
            </a>
          </p>
        </li>
      </ol>
    </div>

    <div v-reveal class="about-columns">
      <div v-if="recentNews.length" class="about-news">
        <h2 class="minor-heading">News</h2>
        <ol class="news-list">
          <li v-for="item in recentNews" :key="item.date + item.text">
            <time :datetime="item.date">{{ item.dateLabel }}</time>
            <span>
              {{ item.text }}
              <a v-if="item.url" :href="item.url" target="_blank" rel="noopener" class="news-more">More</a>
            </span>
          </li>
        </ol>
      </div>

      <aside v-if="PROFILE.thesis" class="about-side">
        <div class="card thesis-card">
          <h2 class="minor-heading">Doctoral thesis</h2>
          <p class="thesis-title">{{ PROFILE.thesis.title }}</p>
          <p v-if="PROFILE.thesis.status" class="muted small">{{ PROFILE.thesis.status }}</p>
        </div>
      </aside>
    </div>
  </section>
</template>
