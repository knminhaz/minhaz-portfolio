<script setup lang="ts">
import { computed, inject } from 'vue'
// @ts-ignore
import cvData from 'virtual:cv-data'
import ThemeToggle from './ThemeToggle.vue'
import { buildSocialLinks } from '../data/socials'
import { scrollToSection, type SectionId } from '../utils/sectionNavigation'

const activeSection = inject('activeSection')
const header = cvData.header

const navItems: { id: SectionId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
  { id: 'research', label: 'Research', icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z' },
  { id: 'publications', label: 'Publications', icon: 'M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 14H8v-2h8v2zm0-4H8v-2h8v2zm-3-4H8V6h5v2z' },
  { id: 'cv', label: 'CV', icon: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z' },
]

const socials = computed(() => buildSocialLinks([
  ...header.links,
  { label: 'GitHub', url: 'https://github.com/minhaz-mahmood' },
]))

const orcidLink = computed(() =>
  socials.value.find((social) => social.label === 'ORCID')?.url ?? 'https://orcid.org/0009-0000-8116-424X'
)

function navigate(sectionId: SectionId) {
  scrollToSection(sectionId)
}
</script>

<template>
  <aside class="sidebar" role="navigation" aria-label="Site navigation">
    <div class="sidebar-logo">
      <div class="sidebar-brand-row">
        <div>
          <div class="monogram" aria-hidden="true">MM</div>
          <div class="sidebar-name">{{ header.name }}</div>
          <div class="sidebar-affil">PhD Candidate | UKM</div>
        </div>
        <ThemeToggle />
      </div>
    </div>

    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.id"
        class="nav-item"
        :class="{ active: activeSection === item.id }"
        :aria-current="activeSection === item.id ? 'page' : undefined"
        @click="navigate(item.id)"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="item.icon" />
        </svg>
        {{ item.label }}
      </button>
    </nav>

    <div class="sidebar-divider" />
    <div class="sidebar-section-label">Profiles</div>
    <div class="social-links">
      <a
        v-for="social in socials"
        :key="social.label"
        :href="social.url"
        :aria-label="social.label"
        class="social-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="social.path" />
        </svg>
      </a>
    </div>

    <div class="sidebar-footer">
      <a :href="`mailto:${header.email}`" class="contact-pill">
        {{ header.email }}
      </a>
      <a :href="orcidLink" target="_blank" rel="noopener" class="contact-pill">
        ORCID
      </a>
    </div>

    <div class="sidebar-mobile-theme">
      <ThemeToggle />
    </div>
  </aside>
</template>
