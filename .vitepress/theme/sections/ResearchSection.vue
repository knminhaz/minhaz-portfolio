<script setup lang="ts">
import { RESEARCH_PROJECTS } from '../data/research'
import { PROFILE } from '../data/profile'
import { formatChem } from '../utils/chem'

const published = RESEARCH_PROJECTS.filter((project) => project.status === 'published')
const ongoing = RESEARCH_PROJECTS.filter((project) => project.status === 'ongoing')
</script>

<template>
  <section id="research" class="section" aria-labelledby="research-title">
    <header class="section-head">
      <h2 id="research-title" tabindex="-1">Research</h2>
      <p class="section-lede">
        My work connects {{ PROFILE.researchAreas.map((area) => area.toLowerCase()).join(', ') }}.
        Each theme below states the question, the approach and the contribution, with the papers that support it.
      </p>
    </header>

    <ol class="research-list">
      <li v-for="(project, index) in published" :key="project.id" class="research-item">
        <h3 class="research-title"><span class="research-index">{{ index + 1 }}.</span> <span v-html="formatChem(project.title)" /></h3>

        <dl class="research-facts">
          <div><dt>Question</dt><dd v-html="formatChem(project.question)" /></div>
          <div><dt>Approach</dt><dd v-html="formatChem(project.approach)" /></div>
          <div><dt>Contribution</dt><dd v-html="formatChem(project.contribution)" /></div>
          <div v-if="project.methods.length"><dt>Methods</dt><dd class="muted">{{ project.methods.join(', ') }}</dd></div>
        </dl>

        <div v-if="project.publications.length" class="research-papers">
          <p class="label">Key papers</p>
          <ul>
            <li v-for="paper in project.publications" :key="paper.slug">
              <a :href="paper.href" target="_blank" rel="noopener noreferrer" v-html="formatChem(paper.title)" />
              <span class="muted">
                — <em>{{ paper.venue }}</em>, {{ paper.year }}<template v-if="paper.authorRole === 'first'"> · first author</template>
              </span>
            </li>
          </ul>
        </div>
      </li>
    </ol>

    <div v-if="ongoing.length" class="research-ongoing">
      <h3 class="minor-heading">Ongoing work</h3>
      <p class="muted small">Directions under active development; no publication is linked yet.</p>
      <ul class="ongoing-list">
        <li v-for="project in ongoing" :key="project.id">
          <strong v-html="`${formatChem(project.title)}.`" />{{ ' ' }}<span v-html="formatChem(`${project.question} ${project.approach}`)" />
        </li>
      </ul>
    </div>
  </section>
</template>
