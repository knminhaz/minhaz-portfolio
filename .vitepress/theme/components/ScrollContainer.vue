<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useActiveSection } from '../composables/useActiveSection'
import HeroSection from '../sections/HeroSection.vue'
import ResearchSection from '../sections/ResearchSection.vue'
import PublicationsSection from '../sections/PublicationsSection.vue'
import CVSection from '../sections/CVSection.vue'
import { SECTION_IDS, scrollToSection, sectionForPath, syncUrlToSection, type SectionId } from '../utils/sectionNavigation'

const emit = defineEmits<{
  (event: 'section-change', section: SectionId): void
}>()

const props = defineProps<{
  isMobile: boolean
}>()

const { activeSection: observed } = useActiveSection([...SECTION_IDS])
let initialized = false

watch(observed, (sectionId) => {
  emit('section-change', sectionId)
  if (initialized) syncUrlToSection(sectionId)
})

function onKeyDown(event: KeyboardEvent) {
  if (props.isMobile) return
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

  const target = event.target as HTMLElement | null
  const tagName = target?.tagName?.toLowerCase()
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') return

  const currentIndex = SECTION_IDS.indexOf(observed.value)
  const section = document.getElementById(observed.value)
  const inner = section?.querySelector('.section-inner') as HTMLElement | null

  if (inner) {
    const atBottom = Math.abs(inner.scrollHeight - inner.scrollTop - inner.clientHeight) < 4
    const atTop = inner.scrollTop < 4

    if (event.key === 'ArrowDown' && !atBottom) return
    if (event.key === 'ArrowUp' && !atTop) return
  }

  if (event.key === 'ArrowDown' && currentIndex < SECTION_IDS.length - 1) {
    event.preventDefault()
    scrollToSection(SECTION_IDS[currentIndex + 1])
  }

  if (event.key === 'ArrowUp' && currentIndex > 0) {
    event.preventDefault()
    scrollToSection(SECTION_IDS[currentIndex - 1])
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)

  const initialSection = sectionForPath(window.location.pathname)
  emit('section-change', initialSection)

  requestAnimationFrame(() => {
    if (initialSection !== 'home') {
      scrollToSection(initialSection, 'auto')
      syncUrlToSection(initialSection)
    }
    initialized = true
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <main class="scroll-main" id="scroll-root" tabindex="-1" aria-label="Main content">
    <HeroSection />
    <ResearchSection />
    <PublicationsSection />
    <CVSection />
  </main>
</template>
