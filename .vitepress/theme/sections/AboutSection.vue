<script setup lang="ts">
import profileImage from '../../../assets/profile.jpg'
import { buildSocialLinks } from '../data/socials'
import { CV_DOCUMENTS, NEWS, PRIMARY_CV, PROFILE } from '../data/profile'
import { PUBLICATION_METRICS } from '../data/publications'
import { formatChem } from '../utils/chem'

const links = buildSocialLinks([
  ...(PROFILE.contact.email ? [{ label: 'Email', url: `mailto:${PROFILE.contact.email}` }] : []),
  ...PROFILE.links,
])
const secondaryCvs = CV_DOCUMENTS.filter((document) => document !== PRIMARY_CV)
const recentNews = NEWS.slice(0, 6)

const record = [
  { label: 'Publications', value: PUBLICATION_METRICS.total },
  { label: 'First-author', value: PUBLICATION_METRICS.firstAuthorCount },
  { label: 'Citations', value: PUBLICATION_METRICS.totalCitations },
  { label: 'h-index', value: PUBLICATION_METRICS.hIndex },
].filter((entry) => entry.value !== null && entry.value !== undefined)
</script>

<template>
  <section id="home" class="section about" aria-labelledby="about-title">
    <div class="about-grid">
      <figure class="about-portrait">
        <img :src="profileImage" :alt="`Portrait of ${PROFILE.name}`" width="220" height="275" loading="eager" decoding="async" />
      </figure>

      <div class="about-body">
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

        <p v-if="PROFILE.researchAreas.length" class="about-interests">
          <span class="label">Research interests</span>
          {{ PROFILE.researchAreas.join(' · ') }}
        </p>

        <p v-if="PROFILE.availability.show" class="notice">{{ PROFILE.availability.message }}</p>

        <ul class="link-row" aria-label="Contact and academic profiles">
          <li v-for="link in links" :key="link.label">
            <a :href="link.url" :target="link.label === 'Email' ? undefined : '_blank'" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="link.path" /></svg>
              {{ link.label }}
            </a>
          </li>
        </ul>

        <div v-if="PRIMARY_CV" class="about-actions">
          <a class="button" :href="PRIMARY_CV.href" target="_blank" rel="noopener">Download CV (PDF)</a>
          <a v-for="document in secondaryCvs" :key="document.id" class="button button-quiet" :href="document.href" target="_blank" rel="noopener">
            {{ document.label }}
          </a>
        </div>
      </div>
    </div>

    <div class="about-columns">
      <div v-if="recentNews.length" class="about-news">
        <h2 class="minor-heading">News</h2>
        <ul class="news-list">
          <li v-for="item in recentNews" :key="item.date + item.text">
            <time :datetime="item.date">{{ item.dateLabel }}</time>
            <span>
              {{ item.text }}
              <a v-if="item.url" :href="item.url" target="_blank" rel="noopener" class="news-more">More</a>
            </span>
          </li>
        </ul>
      </div>

      <div class="about-side">
        <div v-if="PROFILE.thesis">
          <h2 class="minor-heading">Doctoral thesis</h2>
          <p class="thesis-title">{{ PROFILE.thesis.title }}</p>
          <p v-if="PROFILE.thesis.status" class="muted small">{{ PROFILE.thesis.status }}</p>
        </div>

        <div v-if="record.length">
          <h2 class="minor-heading">Record</h2>
          <dl class="record">
            <div v-for="entry in record" :key="entry.label">
              <dt>{{ entry.label }}</dt>
              <dd>{{ entry.value }}</dd>
            </div>
          </dl>
          <p class="muted small">
            Citations and h-index from
            <a :href="PUBLICATION_METRICS.scholarProfileUrl" target="_blank" rel="noopener">Google Scholar</a>.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
