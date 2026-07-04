<script setup lang="ts">
import { provide, ref } from 'vue'
import Sidebar from './components/Sidebar.vue'
import MobileHeader from './components/MobileHeader.vue'
import MobileNav from './components/MobileNav.vue'
import ScrollContainer from './components/ScrollContainer.vue'
import { useTheme } from './composables/useTheme'
import { useViewport } from './composables/useViewport'

const activeSection = ref('home')
provide('activeSection', activeSection)
useTheme()
const { isMobile, layoutMode } = useViewport()
</script>

<template>
  <a class="skip-link" href="#scroll-root">Skip to content</a>
  <div class="portfolio-layout" :class="`layout-${layoutMode}`">
    <MobileHeader v-if="isMobile" />
    <Sidebar v-else />
    <ScrollContainer :is-mobile="isMobile" @section-change="activeSection = $event" />
    <MobileNav v-if="isMobile" />
  </div>
</template>
