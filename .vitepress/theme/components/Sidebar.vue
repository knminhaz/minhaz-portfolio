<script setup>
import { inject } from 'vue'

const activeSection = inject('activeSection')

const navItems = [
  { id: 'home',         label: 'Home',         icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
  { id: 'research',     label: 'Research',      icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z' },
  { id: 'publications', label: 'Publications',  icon: 'M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 14H8v-2h8v2zm0-4H8v-2h8v2zm-3-4H8V6h5v2z' },
  { id: 'cv',           label: 'CV',            icon: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z' },
]

// Simple Icons SVG paths (CC0)
const socials = [
  {
    label: 'Google Scholar',
    url: 'https://scholar.google.com/citations?hl=en&user=yMHoydQAAAAJ',
    // Graduation cap (mortar-board) — standard Scholar mark
    path: 'M5.242 13.769L0 9.5 12 0l12 9.5-5.242 4.269C17.548 11.249 14.978 9.5 12 9.5c-2.977 0-5.548 1.748-6.758 4.269zM12 10a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
  },
  {
    label: 'ResearchGate',
    url: 'https://www.researchgate.net/profile/Minhaz-Mahmood',
    // ResearchGate "RG" letterform — Simple Icons canonical path
    path: 'M19.586 0c-.818 0-1.508.19-2.073.565-.563.377-.97.936-1.213 1.68a3.193 3.193 0 0 0-.112.437 8.365 8.365 0 0 0-.079.53 9 9 0 0 0-.05.727c-.01.282-.013.621-.013 1.016a31.121 31.121 0 0 0 .015 1.017 9 9 0 0 0 .05.727 7.946 7.946 0 0 0 .079.53 3.32 3.32 0 0 0 .112.438c.244.743.65 1.303 1.213 1.68.565.375 1.255.565 2.073.565.608 0 1.29-.144 2.048-.435l.082 1.64a6.727 6.727 0 0 1-2.13.344c-1.254 0-2.294-.3-3.12-.9-.827-.6-1.408-1.446-1.742-2.543a7.547 7.547 0 0 1-.146-.703l-.086-.685a20.9 20.9 0 0 1-.047-1.03c-.005-.36-.008-.73-.008-1.11 0-.38.003-.75.008-1.11.005-.36.02-.683.047-1.03l.086-.685c.038-.25.087-.484.146-.703.334-1.097.915-1.943 1.742-2.543.826-.6 1.866-.9 3.12-.9.734 0 1.434.11 2.104.33l-.101 1.618c-.63-.228-1.284-.343-1.973-.343zm-9.15.06h3.47c2.222 0 3.814.892 3.814 2.952 0 1.505-.796 2.557-1.98 2.98l2.302 4.106H16.1l-2.09-3.815H12.77V10.1H10.43V.06zm2.323 1.672v3.29h1.312c1.19 0 1.825-.618 1.825-1.668 0-.99-.67-1.622-1.825-1.622h-1.312z',
  },
  {
    label: 'ORCID',
    url: 'https://orcid.org/0009-0000-8116-424X',
    // ORCID official iD mark (circle + i/D letterforms)
    path: 'M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z',
  },
  {
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/minhaz-mahmood-a5a9a7171/',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  {
    label: 'GitHub',
    url: 'https://github.com/minhaz-mahmood',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
]

function scrollTo(id) {
  // Scroll the snap container directly — avoids the scroll-snap race condition
  // where scrollIntoView() and mandatory snap fight each other and snap back to #home.
  const container = document.getElementById('scroll-root')
  const target    = document.getElementById(id)
  if (container && target) {
    container.scrollTo({ top: target.offsetTop, behavior: 'smooth' })
  }
}
</script>

<template>
  <aside class="sidebar" role="navigation" aria-label="Site navigation">
    <!-- Logo + identity -->
    <div class="sidebar-logo">
      <div class="monogram" aria-hidden="true">MM</div>
      <div class="sidebar-name">Minhaz Mahmood</div>
      <div class="sidebar-affil">PhD Candidate · UKM</div>
    </div>

    <!-- Navigation -->
    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.id"
        class="nav-item"
        :class="{ active: activeSection === item.id }"
        @click="scrollTo(item.id)"
        :aria-current="activeSection === item.id ? 'page' : undefined"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="item.icon" />
        </svg>
        {{ item.label }}
      </button>
    </nav>

    <!-- Social links -->
    <div class="sidebar-divider" />
    <div class="sidebar-section-label">Profiles</div>
    <div class="social-links">
      <a
        v-for="s in socials"
        :key="s.label"
        :href="s.url"
        :aria-label="s.label"
        class="social-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="s.path" />
        </svg>
      </a>
    </div>

    <!-- Footer contact -->
    <div class="sidebar-footer">
      <a href="mailto:p129271@siswa.ukm.edu.my" class="contact-pill">
        ✉ p129271@siswa.ukm.edu.my
      </a>
      <a href="https://orcid.org/0009-0000-8116-424X" target="_blank" rel="noopener" class="contact-pill">
        ORCID 0009-0000-8116-424X
      </a>
    </div>
  </aside>
</template>
