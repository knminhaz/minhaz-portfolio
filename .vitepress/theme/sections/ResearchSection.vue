<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import MathBlock from '../components/MathBlock.vue'

const projects = [
  {
    icon: '🔬',
    title: 'Bio-Inspired Nano-Architectures for Light Funnelling',
    desc: 'Designing photonic structures inspired by moth-eye arrays and chloroplast stacking to achieve broadband photon convergence, decoupling optical path length from physical absorber thickness.',
    tags: ['Lumerical FDTD', 'Nanophotonics', 'Bio-Inspired'],
    status: 'progress',
    statusLabel: '● In Progress',
  },
  {
    icon: '⚡',
    title: 'Novel Oxide Electron Transport Layers',
    desc: 'Cu-doped SrTiO₃, Sr-doped BaTiO₃, and amorphous BaTiO₃ as high-performance replacements for TiO₂/SnO₂. Combined FDTD + SCAPS-1D pipeline for full J–V prediction from first principles.',
    tags: ['SCAPS-1D', 'Lumerical FDTD', 'ETL Engineering', 'RF Sputtering'],
    status: 'published',
    statusLabel: '✓ Published · Solar Energy 2024–2026',
  },
  {
    icon: '💡',
    title: 'Plasmonic Enhancement & Resonant Mode Tuning',
    desc: 'Dielectric shells as resonant mode tuners for plasmonic nanoparticles — unlocking superior visible-spectrum photon capture. Plasmonic bowtie nanoantennas for virus detection & optical trapping.',
    tags: ['Plasmonics', 'Lumerical FDTD', 'Nanoantennas'],
    status: 'published',
    statusLabel: '✓ Published · J. Mater. Chem. A 2026',
  },
  {
    icon: '🌿',
    title: 'Lead-Free Cs₂AgBiBr₆ Double Perovskites',
    desc: 'Optimising lead-free double perovskite absorbers via combined SCAPS-1D and FDTD simulation. Maps interplay between optical absorption, band alignment, and carrier recombination.',
    tags: ['SCAPS-1D', 'Lead-Free', 'Device Physics'],
    status: 'published',
    statusLabel: '✓ Published · Sustainable Energy & Fuels 2024',
  },
  {
    icon: '⚙️',
    title: 'Multi-Physics Co-Simulation Pipeline',
    desc: 'Bridging Lumerical FDTD optical generation profiles with CHARGE (carrier transport) and HEAT (thermal) via lumapi Python automation — full-device J–V, EQE, and thermal stability prediction.',
    tags: ['Lumerical CHARGE', 'Lumerical HEAT', 'lumapi', 'Python'],
    status: 'progress',
    statusLabel: '● Active Development',
  },
]

// ── Scroll-triggered entrance animations ─────────────────────────────────
const sectionRef = ref(null)
let observer = null

onMounted(() => {
  if (!sectionRef.value) return
  const items = sectionRef.value.querySelectorAll('.animate-on-scroll')
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible')
          observer.unobserve(e.target) // fire once
        }
      }
    },
    { threshold: 0.1 }
  )
  items.forEach(el => observer.observe(el))
})

onBeforeUnmount(() => observer?.disconnect())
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
        photovoltaic device efficiency — from ETL design to bio-inspired nanophotonic light trapping.
      </p>

      <div class="research-grid">
        <div
          v-for="(p, i) in projects"
          :key="p.title"
          class="research-card animate-on-scroll"
          :style="`transition-delay:${i * 0.07}s`"
        >
          <div class="rc-icon" aria-hidden="true">{{ p.icon }}</div>
          <div class="rc-title">{{ p.title }}</div>
          <div class="rc-desc">{{ p.desc }}</div>
          <div class="rc-tags">
            <span v-for="tag in p.tags" :key="tag" class="rc-tag blue">{{ tag }}</span>
          </div>
          <div class="rc-status" :class="p.status">{{ p.statusLabel }}</div>
        </div>
      </div>

      <!-- PCE Equation — rendered via KaTeX client-side -->
      <div class="equation-block animate-on-scroll" style="transition-delay:.38s">
        <div class="eq-label">Key Metric</div>
        <div style="flex:1">
          <MathBlock formula="\text{PCE} = \dfrac{V_{oc} \cdot J_{sc} \cdot FF}{P_{in}} \times 100\%" />
          <div class="eq-caption" style="margin-top:12px;">
            Power Conversion Efficiency — the central figure of merit unifying optical
            (J<sub>sc</sub>) and electronic (V<sub>oc</sub>, FF) design objectives
            targeted across all five research thrusts above. Standard: P<sub>in</sub> = 100 mW·cm⁻².
          </div>
        </div>
      </div>

      <!-- Affiliation -->
      <div class="animate-on-scroll" style="margin-top:28px;font-size:12.5px;color:var(--text-3);line-height:1.7;border-top:1px solid var(--border);padding-top:20px;transition-delay:.45s">
        <strong style="color:var(--text-2)">Affiliation</strong><br>
        Dept. of Electrical, Electronic &amp; Systems Engineering &amp; SERI,
        Universiti Kebangsaan Malaysia (UKM) ·
        Supervisor:
        <a href="mailto:tariqul@ukm.edu.my" style="color:var(--brand-blue);">Prof. Dr. Mohammad Tariqul Islam</a>
      </div>
    </div>
  </section>
</template>
