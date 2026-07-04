<script setup lang="ts">
import { computed, inject } from 'vue'
// @ts-ignore
import cvData from 'virtual:cv-data'
import ThemeToggle from './ThemeToggle.vue'
import { buildSocialLinks } from '../data/socials'
import { NAV_ITEMS } from '../data/navigation'
import { scrollToSection, type SectionId } from '../utils/sectionNavigation'

const activeSection = inject('activeSection')
const header = cvData.header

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
        v-for="item in NAV_ITEMS"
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
  </aside>
</template>
