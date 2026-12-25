<script setup lang="ts">
import { PROFILE } from '../data/profile'
import { PUBLICATION_METRICS } from '../data/publications'

const year = new Date().getFullYear()
const updated = PUBLICATION_METRICS.lastSyncedAt
  ? new Date(PUBLICATION_METRICS.lastSyncedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  : null
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer-inner">
      <p>
        © {{ year }} {{ PROFILE.name }}
        <template v-if="PROFILE.affiliation.name"> · {{ PROFILE.affiliation.name }}</template>
      </p>
      <p class="site-footer-meta">
        <a v-if="PROFILE.contact.email" :href="`mailto:${PROFILE.contact.email}`">{{ PROFILE.contact.email }}</a>
        <template v-if="updated"> · Citation data from Google Scholar, {{ updated }}</template>
      </p>
    </div>
  </footer>
</template>
