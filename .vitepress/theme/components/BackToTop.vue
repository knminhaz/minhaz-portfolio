<script setup lang="ts">
import { computed } from 'vue'
import { useScroll } from '../composables/useScroll'
import { scrollToSection } from '../utils/sectionNavigation'

const { scrollY } = useScroll()
const visible = computed(() => scrollY.value > 900)
</script>

<template>
  <button
    type="button"
    class="back-to-top"
    :class="{ visible }"
    :tabindex="visible ? 0 : -1"
    :aria-hidden="!visible"
    aria-label="Back to top"
    @click="scrollToSection('home')"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg>
  </button>
</template>
