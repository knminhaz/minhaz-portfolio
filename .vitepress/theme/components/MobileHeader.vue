<script setup lang="ts">
// @ts-ignore
import cvData from 'virtual:cv-data'
import ThemeToggle from './ThemeToggle.vue'

const header = cvData.header
</script>

<template>
  <header class="mobile-header" role="banner">
    <div class="mobile-header-copy">
      <div class="mobile-header-name">{{ header.name }}</div>
      <div class="mobile-header-affil">PhD Candidate | UKM</div>
    </div>

    <ThemeToggle />
  </header>
</template>
