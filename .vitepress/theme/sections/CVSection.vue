<script setup lang="ts">
// @ts-ignore
import cvData from 'virtual:cv-data'
import { CV_DOCUMENTS, PROFILE } from '../data/profile'
import { PUBLICATION_METRICS } from '../data/publications'
import { scrollToSection } from '../utils/sectionNavigation'

const experience = cvData.experience ?? []
// Academic convention: research appointments first, industry roles separately.
const RESEARCH_PATTERN = /universit|faculty|research|institute|laborator|postdoc|fellow/i
const researchExperience = experience.filter((entry: any) => RESEARCH_PATTERN.test(`${entry.org} ${entry.role}`))
const otherExperience = experience.filter((entry: any) => !RESEARCH_PATTERN.test(`${entry.org} ${entry.role}`))
const education = cvData.education ?? []
const grants = cvData.grants ?? []
const awards = cvData.awards ?? []
const skills = cvData.skills ?? []
const certifications = cvData.certifications ?? []
const references = PROFILE.privacy.showReferences ? cvData.references ?? [] : []
const personalInfo = PROFILE.privacy.showPersonalInfo ? Object.entries(cvData.personalInfo ?? {}) : []

function labelize(value: string) {
  return value.split('_').map((token) => token.charAt(0).toUpperCase() + token.slice(1)).join(' ')
}
</script>

<template>
  <section id="cv" class="section" aria-labelledby="cv-title">
    <header class="section-head cv-head">
      <div>
        <h2 id="cv-title" tabindex="-1">Curriculum vitae</h2>
        <p class="section-lede">A summary of my academic record. The PDF versions are the authoritative documents.</p>
      </div>
      <div v-if="CV_DOCUMENTS.length" class="cv-downloads">
        <a
          v-for="document in CV_DOCUMENTS"
          :key="document.id"
          :href="document.href"
          target="_blank"
          rel="noopener"
          class="button"
          :class="{ 'button-quiet': !document.primary }"
        >{{ document.label }} (PDF)</a>
      </div>
    </header>

    <div class="cv-block" v-if="education.length">
      <h3 class="cv-heading">Education</h3>
      <ol class="cv-entries">
        <li v-for="entry in education" :key="entry.institution + entry.date" class="cv-entry">
          <p class="cv-date">{{ entry.date }}</p>
          <div>
            <p class="cv-what"><strong>{{ entry.degree }}</strong></p>
            <p class="cv-where">{{ entry.institution }}<template v-if="entry.location">, {{ entry.location }}</template></p>
            <p v-if="PROFILE.thesis && entry === education[0]" class="cv-note">
              Thesis: <em>{{ PROFILE.thesis.title }}</em>
            </p>
          </div>
        </li>
      </ol>
    </div>

    <div class="cv-block" v-if="researchExperience.length">
      <h3 class="cv-heading">Research experience</h3>
      <ol class="cv-entries">
        <li v-for="entry in researchExperience" :key="entry.org + entry.date" class="cv-entry">
          <p class="cv-date">{{ entry.date }}</p>
          <div>
            <p class="cv-what"><strong>{{ entry.role }}</strong></p>
            <p class="cv-where">{{ entry.org }}<template v-if="entry.location">, {{ entry.location }}</template></p>
            <ul v-if="entry.bullets.length" class="cv-bullets">
              <li v-for="bullet in entry.bullets" :key="bullet">{{ bullet }}</li>
            </ul>
          </div>
        </li>
      </ol>
    </div>

    <div class="cv-block" v-if="otherExperience.length">
      <h3 class="cv-heading">Professional experience</h3>
      <ol class="cv-entries">
        <li v-for="entry in otherExperience" :key="entry.org + entry.date" class="cv-entry">
          <p class="cv-date">{{ entry.date }}</p>
          <div>
            <p class="cv-what"><strong>{{ entry.role }}</strong></p>
            <p class="cv-where">{{ entry.org }}<template v-if="entry.location">, {{ entry.location }}</template></p>
            <ul v-if="entry.bullets.length" class="cv-bullets">
              <li v-for="bullet in entry.bullets" :key="bullet">{{ bullet }}</li>
            </ul>
          </div>
        </li>
      </ol>
    </div>

    <div class="cv-block">
      <h3 class="cv-heading">Publications</h3>
      <div class="cv-entries">
        <div class="cv-entry">
          <p class="cv-date">{{ PUBLICATION_METRICS.total }} articles</p>
          <p>
            {{ PUBLICATION_METRICS.firstAuthorCount }} as first author. The complete, searchable list is in the
            <a href="#publications" @click.prevent="scrollToSection('publications')">Publications</a> section.
          </p>
        </div>
      </div>
    </div>

    <div class="cv-block" v-if="grants.length">
      <h3 class="cv-heading">Research funding</h3>
      <ol class="cv-entries">
        <li v-for="grant in grants" :key="grant.title + grant.date" class="cv-entry">
          <p class="cv-date">{{ grant.date }}</p>
          <div>
            <p class="cv-what">{{ grant.title }}</p>
            <p v-if="grant.role" class="cv-where">{{ grant.role }}</p>
          </div>
        </li>
      </ol>
    </div>

    <div class="cv-block" v-if="awards.length">
      <h3 class="cv-heading">Awards and honours</h3>
      <ul class="cv-entries">
        <li v-for="award in awards" :key="award.title" class="cv-entry cv-entry-plain">
          <p><strong>{{ award.title }}.</strong> {{ award.description }}</p>
        </li>
      </ul>
    </div>

    <div class="cv-block" v-if="skills.length || certifications.length">
      <h3 class="cv-heading">Methods and skills</h3>
      <dl class="cv-skills">
        <div v-for="group in skills" :key="group.category">
          <dt>{{ group.category }}</dt>
          <dd>{{ group.items.join(', ') }}</dd>
        </div>
        <div v-if="certifications.length">
          <dt>Certification</dt>
          <dd>{{ certifications.join(', ') }}</dd>
        </div>
      </dl>
    </div>

    <div class="cv-block" v-if="personalInfo.length">
      <h3 class="cv-heading">Personal information</h3>
      <dl class="cv-skills">
        <div v-for="[key, value] in personalInfo" :key="key">
          <dt>{{ labelize(key) }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
    </div>

    <div class="cv-block">
      <h3 class="cv-heading">References</h3>
      <ul v-if="references.length" class="cv-references">
        <li v-for="reference in references" :key="reference.email">
          <strong>{{ reference.name }}</strong><br />
          {{ reference.role }}, {{ reference.dept }}<br />
          {{ reference.institution }}<br />
          <a :href="`mailto:${reference.email}`">{{ reference.email }}</a>
        </li>
      </ul>
      <p v-else class="cv-entries cv-plain">
        Available on request<template v-if="PROFILE.contact.email">:
          <a :href="`mailto:${PROFILE.contact.email}?subject=${encodeURIComponent('Reference request')}`">{{ PROFILE.contact.email }}</a></template>.
      </p>
    </div>
  </section>
</template>
