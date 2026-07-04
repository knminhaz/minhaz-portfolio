<script setup lang="ts">
import { inject } from 'vue'
import { NAV_ITEMS } from '../data/navigation'
import { scrollToSection } from '../utils/sectionNavigation'

const activeSection = inject('activeSection')

function navigate(sectionId: (typeof NAV_ITEMS)[number]['id']) {
  scrollToSection(sectionId)
}
</script>

<template>
  <nav class="mobile-nav" aria-label="Mobile section navigation">
    <button
      v-for="item in NAV_ITEMS"
      :key="item.id"
      class="mobile-nav-item"
      :class="{ active: activeSection === item.id }"
      :aria-current="activeSection === item.id ? 'page' : undefined"
      @click="navigate(item.id)"
    >
      <svg class="mobile-nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path :d="item.icon" />
      </svg>
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
