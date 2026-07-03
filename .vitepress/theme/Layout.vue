<script setup>
import { ref, provide } from 'vue'
import Sidebar from './components/Sidebar.vue'
import ScrollContainer from './components/ScrollContainer.vue'

const activeSection = ref('home')
provide('activeSection', activeSection)
</script>

<template>
  <div class="portfolio-layout">
    <Sidebar />
    <ScrollContainer :active-section="activeSection" @section-change="activeSection = $event" />
  </div>
</template>
