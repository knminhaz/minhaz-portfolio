<script setup lang="ts">
// @ts-ignore
import cvData from 'virtual:cv-data'
import { PUBLICATION_METRICS } from '../data/publications'
import { CV_SOURCE_PATH } from '../data/site'

const header = cvData.header
const summary = cvData.summary
const experience = cvData.experience.map((entry: any, index: number) => ({ ...entry, current: index === 0 }))
const education = cvData.education
const certifications = cvData.certifications
const skills = cvData.skills
const grants = cvData.grants
const publications = cvData.publications
const awards = cvData.awards
const personalInfoEntries = Object.entries(cvData.personalInfo ?? {})
const references = cvData.references
const awardMarkers = ['01', '02', '03']

function labelize(value: string) {
  return value
    .split('_')
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(' ')
}
</script>

<template>
  <section id="cv" class="section" aria-label="Curriculum Vitae">
    <div class="section-inner">
      <div class="section-header">
        <span class="section-eyebrow">Sourced from CV_2026.tex</span>
        <div class="section-header-line" />
      </div>

      <div class="cv-heading">
        <div>
          <h2 class="section-title" style="margin-bottom:4px;">Curriculum Vitae</h2>
          <p class="cv-heading-meta">
            {{ header.name }} | {{ header.email }} | {{ header.phone }}
          </p>
        </div>
        <a :href="CV_SOURCE_PATH" target="_blank" rel="noopener" class="cv-download-btn cv-download-btn--inline">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
          </svg>
          Download CV Source
        </a>
      </div>

      <p v-if="summary" class="cv-summary-copy">
        {{ summary }}
      </p>

      <div class="cv-layout">
        <div>
          <div class="cv-side-label" style="margin-bottom:16px;">Professional Experience</div>
          <div class="cv-timeline">
            <div
              v-for="entry in experience"
              :key="entry.org + entry.date"
              class="cv-tl-entry"
              :class="{ current: entry.current }"
            >
              <div class="cv-tl-header">
                <div class="cv-tl-org">{{ entry.org }}</div>
                <div class="cv-tl-date">{{ entry.date }}</div>
              </div>
              <div class="cv-tl-role">{{ entry.role }}</div>
              <ul v-if="entry.bullets.length" class="cv-tl-bullets">
                <li v-for="bullet in entry.bullets" :key="bullet">{{ bullet }}</li>
              </ul>
            </div>
          </div>

          <div class="cv-side-label" style="margin-top:32px;margin-bottom:16px;">Education</div>
          <div class="cv-timeline">
            <div
              v-for="(entry, index) in education"
              :key="entry.institution + entry.date"
              class="cv-tl-entry"
              :class="{ current: index === 0 }"
            >
              <div class="cv-tl-header">
                <div class="cv-tl-org">{{ entry.institution }}</div>
                <div class="cv-tl-date">{{ entry.date }}</div>
              </div>
              <div class="cv-tl-role" style="color:var(--text-2);">{{ entry.degree }}</div>
            </div>
          </div>

          <p v-if="certifications.length" class="cv-inline-note">
            Certification: {{ certifications.join(', ') }}
          </p>
        </div>

        <div>
          <div class="cv-side-card">
            <div class="cv-side-label">Technical Skills</div>
            <div v-for="skillGroup in skills" :key="skillGroup.category" class="cv-skill-group">
              <h4>{{ skillGroup.category }}</h4>
              <div class="cv-skill-tags">
                <span v-for="item in skillGroup.items" :key="item" class="cv-skill-tag">{{ item }}</span>
              </div>
            </div>
          </div>

          <div v-if="grants.length" class="cv-side-card">
            <div class="cv-side-label">Research Funding</div>
            <div v-for="grant in grants" :key="grant.title + grant.date" class="cv-card-entry">
              <div class="cv-card-title">{{ grant.title }}</div>
              <div class="cv-card-meta">{{ grant.date }} | {{ grant.role }}</div>
            </div>
          </div>

          <div class="cv-side-card">
            <div class="cv-side-label">Publication Snapshot</div>
            <div class="cv-card-copy">
              {{ PUBLICATION_METRICS.total }} publications |
              {{ PUBLICATION_METRICS.totalCitations }} citations |
              h-index {{ PUBLICATION_METRICS.hIndex }} |
              i10-index {{ PUBLICATION_METRICS.i10Index }}
            </div>
            <div v-for="publication in publications.slice(0, 3)" :key="publication.publisherUrl" class="cv-ref-item">
              <div class="cv-ref-name">
                <a :href="publication.publisherUrl" target="_blank" rel="noopener" class="cv-ref-email">
                  {{ publication.title }}
                </a>
              </div>
              <div class="cv-ref-role">{{ publication.venue }} | {{ publication.year }}</div>
            </div>
          </div>

          <div v-if="personalInfoEntries.length" class="cv-side-card">
            <div class="cv-side-label">Personal Information</div>
            <div v-for="[key, value] in personalInfoEntries" :key="key" class="cv-personal-row">
              <span class="cv-personal-label">{{ labelize(key) }}</span>
              <span class="cv-personal-value">{{ value }}</span>
            </div>
          </div>

          <div v-if="awards.length" class="cv-side-card">
            <div class="cv-side-label">Awards &amp; Honours</div>
            <div v-for="(award, index) in awards" :key="award.title" class="cv-award-item">
              <span class="cv-award-icon" aria-hidden="true">{{ awardMarkers[index] || 'A' }}</span>
              <div>
                <div class="cv-award-title">{{ award.title }}</div>
                <div class="cv-award-desc">{{ award.description }}</div>
              </div>
            </div>
          </div>

          <div v-if="references.length" class="cv-side-card">
            <div class="cv-side-label">References</div>
            <div v-for="reference in references" :key="reference.email" class="cv-ref-item">
              <div class="cv-ref-name">{{ reference.name }}</div>
              <div class="cv-ref-role">{{ reference.role }}<br>{{ reference.dept }}<br>{{ reference.institution }}</div>
              <a :href="`mailto:${reference.email}`" class="cv-ref-email">{{ reference.email }}</a>
            </div>
          </div>

          <a :href="CV_SOURCE_PATH" target="_blank" rel="noopener" class="cv-download-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
            </svg>
            Open CV_2026.tex
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
