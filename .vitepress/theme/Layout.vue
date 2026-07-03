<script setup lang="ts">
import { provide, ref } from 'vue'
import Sidebar from './components/Sidebar.vue'
import ScrollContainer from './components/ScrollContainer.vue'
import { useTheme } from './composables/useTheme'

const activeSection = ref('home')
provide('activeSection', activeSection)
useTheme()
</script>

<template>
  <a class="skip-link" href="#scroll-root">Skip to content</a>
  <div class="portfolio-layout">
    <Sidebar />
    <ScrollContainer @section-change="activeSection = $event" />
  </div>
</template>
