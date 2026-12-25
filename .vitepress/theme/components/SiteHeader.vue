<script setup lang="ts">
import { inject, type Ref } from 'vue'
import { withBase } from 'vitepress'
import ThemeToggle from './ThemeToggle.vue'
import { NAV_ITEMS } from '../data/navigation'
import { PROFILE } from '../data/profile'
import { pathForSection, scrollToSection, type SectionId } from '../utils/sectionNavigation'

const activeSection = inject<Ref<SectionId>>('activeSection')

function navigate(event: MouseEvent, sectionId: SectionId) {
  // Keep normal behaviour for new-tab / modified clicks.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  const target = document.getElementById(sectionId)
  if (!target) return
  event.preventDefault()
  scrollToSection(sectionId)
}
</script>

<template>
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-brand" :href="withBase('/')" @click="navigate($event, 'home')">
        <span class="site-brand-name">{{ PROFILE.name }}</span>
        <span class="site-brand-role">{{ PROFILE.shortAffiliationLine }}</span>
      </a>

      <nav class="site-nav" aria-label="Sections">
        <a
          v-for="item in NAV_ITEMS"
          :key="item.id"
          :href="pathForSection(item.id)"
          class="site-nav-link"
          :class="{ active: activeSection === item.id }"
          :aria-current="activeSection === item.id ? 'location' : undefined"
          @click="navigate($event, item.id)"
        >{{ item.label }}</a>
      </nav>

      <ThemeToggle />
    </div>
  </header>
</template>
