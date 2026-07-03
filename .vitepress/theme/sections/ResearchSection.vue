<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import MathBlock from '../components/MathBlock.vue'

const projects = [
  {
    icon: '01',
    title: 'Bio-Inspired Nano-Architectures for Light Funnelling',
    desc: 'Designing photonic structures inspired by moth-eye arrays and chloroplast stacking to achieve broadband photon convergence while decoupling optical path length from physical absorber thickness.',
    tags: ['Lumerical FDTD', 'Nanophotonics', 'Bio-Inspired'],
    status: 'progress',
    statusLabel: 'In Progress',
  },
  {
    icon: '02',
    title: 'Novel Oxide Electron Transport Layers',
    desc: 'Cu-doped SrTiO3, Sr-doped BaTiO3, and amorphous BaTiO3 as high-performance replacements for TiO2 and SnO2, coupled to an FDTD + SCAPS-1D workflow for full J-V prediction.',
    tags: ['SCAPS-1D', 'Lumerical FDTD', 'ETL Engineering', 'RF Sputtering'],
    status: 'published',
    statusLabel: 'Published | Solar Energy 2024-2026',
  },
  {
    icon: '03',
    title: 'Plasmonic Enhancement and Resonant Mode Tuning',
    desc: 'Dielectric shells as resonant mode tuners for plasmonic nanoparticles, with complementary bowtie nanoantenna work for virus detection and optical trapping.',
    tags: ['Plasmonics', 'Lumerical FDTD', 'Nanoantennas'],
    status: 'published',
    statusLabel: 'Published | J. Mater. Chem. A 2026',
  },
  {
    icon: '04',
    title: 'Lead-Free Cs2AgBiBr6 Double Perovskites',
    desc: 'Optimising lead-free double perovskite absorbers through combined SCAPS-1D and FDTD simulation, mapping optical absorption, band alignment, and carrier recombination.',
    tags: ['SCAPS-1D', 'Lead-Free', 'Device Physics'],
    status: 'published',
    statusLabel: 'Published | Sustainable Energy & Fuels 2024',
  },
  {
    icon: '05',
    title: 'Multi-Physics Co-Simulation Pipeline',
    desc: 'Bridging Lumerical FDTD optical generation profiles with CHARGE and HEAT through lumapi Python automation for J-V, EQE, and thermal stability prediction.',
    tags: ['Lumerical CHARGE', 'Lumerical HEAT', 'lumapi', 'Python'],
    status: 'progress',
    statusLabel: 'Active Development',
  },
]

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
    { threshold: 0.1 }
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
      <p style="color:var(--text-2);font-size:14px;margin-bottom:32px;max-width:620px;line-height:1.7;">
        Investigating how electromagnetic simulation and material engineering jointly determine
        photovoltaic device efficiency, from ETL design to bio-inspired nanophotonic light trapping.
      </p>

      <div class="research-grid">
        <div
          v-for="(project, index) in projects"
          :key="project.title"
          class="research-card animate-on-scroll"
          :style="`transition-delay:${index * 0.07}s`"
        >
          <div class="rc-icon" aria-hidden="true">{{ project.icon }}</div>
          <div class="rc-title">{{ project.title }}</div>
          <div class="rc-desc">{{ project.desc }}</div>
          <div class="rc-tags">
            <span v-for="tag in project.tags" :key="tag" class="rc-tag blue">{{ tag }}</span>
          </div>
          <div class="rc-status" :class="project.status">{{ project.statusLabel }}</div>
        </div>
      </div>

      <div class="equation-block animate-on-scroll" style="transition-delay:.38s">
        <div class="eq-label">Key Metric</div>
        <div style="flex:1">
          <MathBlock formula="\text{PCE} = \dfrac{V_{oc} \cdot J_{sc} \cdot FF}{P_{in}} \times 100\%" />
          <div class="eq-caption" style="margin-top:12px;">
            Power Conversion Efficiency unifies optical (Jsc) and electronic (Voc, FF)
            design objectives across all five research thrusts above. Standard:
            Pin = 100 mW cm^-2.
          </div>
        </div>
      </div>

      <div class="animate-on-scroll" style="margin-top:28px;font-size:12.5px;color:var(--text-3);line-height:1.7;border-top:1px solid var(--border);padding-top:20px;transition-delay:.45s">
        <strong style="color:var(--text-2)">Affiliation</strong><br>
        Dept. of Electrical, Electronic &amp; Systems Engineering and SERI,
        Universiti Kebangsaan Malaysia (UKM) |
        Supervisor:
        <a href="mailto:tariqul@ukm.edu.my" style="color:var(--brand-blue);">Prof. Dr. Mohammad Tariqul Islam</a>
      </div>
    </div>
  </section>
</template>
