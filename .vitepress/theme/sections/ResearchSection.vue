<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive } from 'vue'
import { withBase } from 'vitepress'
import ResearchDiagram from '../components/ResearchDiagram.vue'
import { RESEARCH_PROJECTS, type ResearchProject } from '../data/research'
import { PROFILE } from '../data/profile'
import { SECTIONS } from '../data/sections'
import { formatChem } from '../utils/chem'
import { SHOW_RESEARCH_EVENT, focusAndHighlight } from '../utils/motion'

const published = RESEARCH_PROJECTS.filter((project) => project.status === 'published')
const ongoing = RESEARCH_PROJECTS.filter((project) => project.status === 'ongoing')
const expanded = reactive<Record<string, boolean>>({})

function stats(project: ResearchProject) {
  const papers = project.publications.length
  const firstAuthor = project.publications.filter((paper) => paper.authorRole === 'first').length
  const citations = project.publications.reduce((sum, paper) => sum + (paper.citations ?? 0), 0)
  return { papers, firstAuthor, citations }
}

function figureSrc(src: string) {
  return src.startsWith('/') ? withBase(src) : src
}

async function showProject(event: Event) {
  const id = (event as CustomEvent<string>).detail
  if (!RESEARCH_PROJECTS.some((project) => project.id === id)) return
  expanded[id] = true
  await nextTick()
  focusAndHighlight(document.getElementById(`research-${id}`))
}

onMounted(() => window.addEventListener(SHOW_RESEARCH_EVENT, showProject))
onBeforeUnmount(() => window.removeEventListener(SHOW_RESEARCH_EVENT, showProject))
</script>

<template>
  <section id="research" class="section section-band" aria-labelledby="research-title">
    <header class="section-head">
      <p class="eyebrow">Research</p>
      <h2 id="research-title" tabindex="-1">Research themes</h2>
      <p class="section-lede">
        My work connects {{ PROFILE.researchAreas.map((area) => area.toLowerCase()).join(', ') }}.
        Each theme states the question, the approach and the contribution, with the papers that support it.
      </p>
    </header>

    <ol class="research-grid">
      <li
        v-for="(project, index) in published"
        :id="`research-${project.id}`"
        :key="project.id"
        v-reveal
        class="card research-card"
        tabindex="-1"
      >
        <div class="research-visual">
          <img v-if="project.figure" :src="figureSrc(project.figure.src)" :alt="project.figure.alt" loading="lazy" decoding="async" />
          <ResearchDiagram v-else :kind="project.diagram" />
          <span class="research-number" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
        </div>

        <div class="research-body">
          <h3 class="card-title" data-focus-target tabindex="-1" v-html="formatChem(project.title)" />
          <p class="card-text" v-html="formatChem(project.summary)" />

          <p class="research-stats">
            <span><strong>{{ stats(project).papers }}</strong> {{ stats(project).papers === 1 ? 'paper' : 'papers' }}</span>
            <span v-if="stats(project).firstAuthor"><strong>{{ stats(project).firstAuthor }}</strong> first-author</span>
            <span v-if="stats(project).citations"><strong>{{ stats(project).citations }}</strong> citations</span>
          </p>

          <ul v-if="project.methods.length" class="chip-row chip-row-small" aria-label="Methods">
            <li v-for="method in project.methods" :key="method" class="chip">{{ method }}</li>
          </ul>

          <button
            type="button"
            class="expand-button"
            :aria-expanded="Boolean(expanded[project.id])"
            :aria-controls="`research-details-${project.id}`"
            @click="expanded[project.id] = !expanded[project.id]"
          >
            {{ expanded[project.id] ? 'Hide details' : 'Question, approach and papers' }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>

          <div
            :id="`research-details-${project.id}`"
            class="collapse"
            :class="{ open: expanded[project.id] }"
            :inert="!expanded[project.id] || undefined"
          >
            <div class="collapse-inner">
              <dl class="research-facts">
                <div><dt>Question</dt><dd v-html="formatChem(project.question)" /></div>
                <div><dt>Approach</dt><dd v-html="formatChem(project.approach)" /></div>
                <div><dt>Contribution</dt><dd v-html="formatChem(project.contribution)" /></div>
              </dl>
              <div v-if="project.publications.length" class="research-papers">
                <p class="label">Key papers</p>
                <ul>
                  <li v-for="paper in project.publications" :key="paper.slug">
                    <a :href="paper.href" target="_blank" rel="noopener noreferrer" v-html="formatChem(paper.title)" />
                    <span class="muted">
                      <em>{{ paper.venue }}</em>, {{ paper.year }}<template v-if="paper.authorRole === 'first'"> · first author</template><template v-if="paper.category === 'preprint'"> · preprint</template>
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </li>
    </ol>

    <div v-if="ongoing.length" v-reveal class="research-ongoing">
      <div class="block-head">
        <h3 class="minor-heading">Ongoing work</h3>
        <p class="muted small">Directions under active development, with preprints where available.</p>
      </div>
      <ul class="ongoing-grid">
        <li v-for="project in ongoing" :id="`research-${project.id}`" :key="project.id" class="card ongoing-card" tabindex="-1">
          <div class="research-visual">
            <img v-if="project.figure" :src="figureSrc(project.figure.src)" :alt="project.figure.alt" loading="lazy" decoding="async" />
            <ResearchDiagram v-else :kind="project.diagram" />
          </div>
          <div class="research-body">
            <p class="status-badge"><span aria-hidden="true" />In progress</p>
            <h4 class="card-title" data-focus-target tabindex="-1" v-html="formatChem(project.title)" />
            <p class="card-text" v-html="formatChem(`${project.question} ${project.approach}`)" />
            <div v-if="project.publications.length" class="research-papers">
              <ul>
                <li v-for="paper in project.publications" :key="paper.slug">
                  <a :href="paper.href" target="_blank" rel="noopener noreferrer" v-html="formatChem(paper.title)" />
                  <span class="muted"><em>{{ paper.venue }}</em>, {{ paper.year }}<template v-if="paper.authorRole === 'first'"> · first author</template><template v-if="paper.category === 'preprint'"> · preprint</template></span>
                </li>
              </ul>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <div v-if="SECTIONS.methods.length" v-reveal class="methods-block">
      <h3 class="minor-heading">Methods and tools</h3>
      <div class="methods-grid">
        <div v-for="group in SECTIONS.methods" :key="group.category" class="card methods-card">
          <h4 class="card-title">{{ group.category }}</h4>
          <p v-if="group.description" class="card-text">{{ group.description }}</p>
          <ul class="chip-row chip-row-small">
            <li v-for="item in group.items" :key="item" class="chip">{{ item }}</li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
