<script setup>
import { watch, onMounted, onBeforeUnmount } from 'vue'
import { useActiveSection } from '../composables/useActiveSection'
import HeroSection         from '../sections/HeroSection.vue'
import ResearchSection     from '../sections/ResearchSection.vue'
import PublicationsSection from '../sections/PublicationsSection.vue'
import CVSection           from '../sections/CVSection.vue'

// Note: activeSection prop removed — ScrollContainer owns its own observation state.
// It emits upward; Layout passes the result down to Sidebar via provide/inject.
const emit = defineEmits(['section-change'])

const SECTIONS = ['home', 'research', 'publications', 'cv']
const { activeSection: observed } = useActiveSection(SECTIONS)

watch(observed, (val) => emit('section-change', val))

// Keyboard nav: ArrowDown/Up moves between sections.
// Only intercepts when the active section-inner is scrolled to its boundary,
// avoiding conflicts with in-section scrolling.
function onKeyDown(e) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return

  const idx = SECTIONS.indexOf(observed.value)
  const section = document.getElementById(observed.value)
  const inner = section?.querySelector('.section-inner')

  if (inner) {
    const atBottom = Math.abs(inner.scrollHeight - inner.scrollTop - inner.clientHeight) < 4
    const atTop    = inner.scrollTop < 4

    // ArrowDown: only jump if already at the bottom of inner scroll (or no inner scroll)
    if (e.key === 'ArrowDown') {
      if (!atBottom) return                                      // let native scroll handle
      if (idx < SECTIONS.length - 1) {
        e.preventDefault()
        document.getElementById(SECTIONS[idx + 1])?.scrollIntoView({ behavior: 'smooth' })
      }
    }
    // ArrowUp: only jump if already at the top of inner scroll
    if (e.key === 'ArrowUp') {
      if (!atTop) return
      if (idx > 0) {
        e.preventDefault()
        document.getElementById(SECTIONS[idx - 1])?.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }
}

onMounted(()       => window.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <main class="scroll-main" id="scroll-root" tabindex="-1" aria-label="Main content">
    <HeroSection />
    <ResearchSection />
    <PublicationsSection />
    <CVSection />
  </main>
</template>
