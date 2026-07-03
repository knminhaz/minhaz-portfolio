<script setup lang="ts">
import { computed } from 'vue'
import { useTheme } from '../composables/useTheme'

const { theme, toggleTheme } = useTheme()
const nextThemeLabel = computed(() => (theme.value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'))
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    :aria-label="nextThemeLabel"
    :title="nextThemeLabel"
    @click="toggleTheme"
  >
    <span class="theme-toggle-icon" aria-hidden="true">
      <svg v-if="theme === 'dark'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M12 3v2.2M12 18.8V21M4.93 4.93l1.56 1.56M17.5 17.5l1.57 1.57M3 12h2.2M18.8 12H21M4.93 19.07l1.56-1.56M17.5 6.5l1.57-1.57" />
        <circle cx="12" cy="12" r="4.4" />
      </svg>
      <svg v-else viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.742 13.045a8.1 8.1 0 0 1-9.787-9.787 9 9 0 1 0 9.787 9.787Z" />
      </svg>
    </span>
    <span class="theme-toggle-copy">
      {{ theme === 'dark' ? 'Light mode' : 'Dark mode' }}
    </span>
  </button>
</template>
