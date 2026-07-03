<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import MathBlock from '../components/MathBlock.vue'
import { RESEARCH_PROJECTS } from '../data/research'

const sectionRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!sectionRef.value) return

  const items = sectionRef.value.querySelectorAll('.animate-on-scroll')
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-visible')
        observer?.unobserve(entry.target)
      }
    },
    { threshold: 0.12 }
  )

  items.forEach((item) => observer?.observe(item))
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <section id="research" class="section" ref="sectionRef" aria-label="Research projects">
    <div class="section-inner">
      <div class="section-header">
        <span class="section-eyebrow">Current Work</span>
        <div class="section-header-line" />
      </div>

      <h2 class="section-title">Research</h2>
      <p class="section-copy">
        Investigating how electromagnetic simulation and materials engineering jointly determine
        photovoltaic device efficiency, from ETL design to bio-inspired nanophotonic light trapping.
        Published tracks below now cite their underlying papers directly instead of relying on placeholder imagery.
      </p>

      <div class="research-showcase">
        <article
          v-for="(project, index) in RESEARCH_PROJECTS"
          :key="project.title"
          class="research-card animate-on-scroll"
          :style="`transition-delay:${index * 0.05}s`"
        >
          <div class="research-card-media">
            <div class="research-figure" :class="`tone-${project.visualTone}`">
              <div class="research-figure-topline">
                <span class="research-figure-eyebrow">{{ project.figureEyebrow }}</span>
                <span class="research-figure-pill" :class="project.status">{{ project.statusLabel }}</span>
              </div>

              <div class="research-figure-metrics">
                <div v-for="metric in project.metrics" :key="metric.label" class="research-figure-metric">
                  <span class="research-figure-value">{{ metric.value }}</span>
                  <span class="research-figure-label">{{ metric.label }}</span>
                </div>
              </div>

              <p class="research-figure-caption">{{ project.figureCaption }}</p>

              <div
                v-if="project.relatedPublications.length"
                class="research-figure-sources"
                aria-label="Supporting publications"
              >
                <a
                  v-for="paper in project.relatedPublications.slice(0, 2)"
                  :key="paper.slug"
                  :href="paper.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="research-figure-source-link"
                >
                  {{ paper.shortTitle }}
                  <span>{{ paper.year }}</span>
                </a>
              </div>
            </div>
          </div>
          <div class="research-card-body">
            <div class="research-card-topline">
              <div class="rc-title">{{ project.title }}</div>
              <div class="rc-status" :class="project.status">{{ project.statusLabel }}</div>
            </div>
            <p class="rc-desc"><strong>Problem:</strong> {{ project.problem }}</p>
            <p class="rc-desc"><strong>Method:</strong> {{ project.method }}</p>
            <p class="rc-desc"><strong>Result:</strong> {{ project.result }}</p>
            <div class="rc-tags">
              <span v-for="tag in project.tags" :key="tag" class="rc-tag blue">{{ tag }}</span>
            </div>

            <div class="research-source-block">
              <div class="research-source-label">
                {{ project.relatedPublications.length ? 'Supporting publications' : 'Research focus' }}
              </div>

              <div v-if="project.relatedPublications.length" class="research-source-links">
                <a
                  v-for="paper in project.relatedPublications"
                  :key="paper.slug"
                  :href="paper.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="research-source-link"
                >
                  <span class="research-source-title">{{ paper.title }}</span>
                  <span class="research-source-meta">{{ paper.venue }} | {{ paper.year }} | {{ paper.citations }} citations</span>
                </a>
              </div>

              <p v-else class="research-source-copy">{{ project.supportingNote }}</p>
            </div>
          </div>
        </article>
      </div>

      <div class="equation-block animate-on-scroll" style="transition-delay:.34s">
        <div class="eq-label">Key Metric</div>
        <div style="flex:1">
          <MathBlock formula="\text{PCE} = \dfrac{V_{oc} \cdot J_{sc} \cdot FF}{P_{in}} \times 100\%" />
          <div class="eq-caption" style="margin-top:12px;">
            Power-conversion efficiency unifies optical (Jsc) and electronic (Voc, FF)
            design objectives across the research program. Standard:
            Pin = 100 mW cm^-2.
          </div>
        </div>
      </div>

      <div class="affiliation-note animate-on-scroll" style="transition-delay:.42s">
        <strong>Affiliation</strong><br>
        Dept. of Electrical, Electronic &amp; Systems Engineering and SERI,
        Universiti Kebangsaan Malaysia (UKM) |
        Supervisor:
        <a href="mailto:tariqul@ukm.edu.my">Prof. Dr. Mohammad Tariqul Islam</a>
      </div>
    </div>
  </section>
</template>
