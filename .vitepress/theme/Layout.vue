<script setup lang="ts">
import { nextTick, onMounted, provide, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import QuickSearch from './components/QuickSearch.vue'
import BackToTop from './components/BackToTop.vue'
import AboutSection from './sections/AboutSection.vue'
import ResearchSection from './sections/ResearchSection.vue'
import PublicationsSection from './sections/PublicationsSection.vue'
import CVSection from './sections/CVSection.vue'
import { useTheme } from './composables/useTheme'
import { useActiveSection } from './composables/useActiveSection'
import { SECTION_IDS, scrollToSection, sectionForPath, syncUrlToSection } from './utils/sectionNavigation'

const { page } = useData()
useTheme()

const { activeSection } = useActiveSection(SECTION_IDS)
provide('activeSection', activeSection)

let initialized = false
watch(activeSection, (sectionId) => {
  if (initialized && !page.value.isNotFound) syncUrlToSection(sectionId)
})

onMounted(async () => {
  if (page.value.isNotFound) return
  const initialSection = sectionForPath(window.location.pathname)
  // The browser would otherwise restore an old scroll offset after our deep-link jump.
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
  await nextTick()
  if (initialSection === 'home') {
    initialized = true
    return
  }

  // Keep a deep-linked section pinned while fonts and images settle (they change
  // the height of everything above it); stop as soon as the visitor scrolls.
  const main = document.getElementById('main')
  const pin = () => scrollToSection(initialSection, 'instant')
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(pin) : null
  const userEvents = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const
  const release = () => {
    observer?.disconnect()
    userEvents.forEach((name) => window.removeEventListener(name, release))
    initialized = true
  }
  pin()
  if (main) observer?.observe(main)
  userEvents.forEach((name) => window.addEventListener(name, release, { passive: true }))
  window.setTimeout(release, 3000)
})
</script>

<template>
  <!-- vp-raw: section links are in-page scrolls, so VitePress's client router must not intercept them. -->
  <div class="vp-raw site-root">
  <a class="skip-link" href="#main">Skip to content</a>
  <SiteHeader />

  <main v-if="page.isNotFound" id="main" class="page not-found" tabindex="-1">
    <h1>Page not found</h1>
    <p>The page you were looking for does not exist or has moved.</p>
    <p><a :href="withBase('/')">Return to the homepage</a></p>
  </main>

  <main v-else id="main" class="page" tabindex="-1">
    <AboutSection />
    <ResearchSection />
    <PublicationsSection />
    <CVSection />
  </main>

  <SiteFooter />
  <template v-if="!page.isNotFound">
    <QuickSearch />
    <BackToTop />
  </template>
  </div>
</template>
