<script setup>
/**
 * PublicationList.vue
 *
 * Source of truth for all publications.
 * Last synced against CV_2026.tex + Google Scholar (yMHoydQAAAAJ).
 *
 * Features:
 *  - 10 real publication records with DOIs, venues, years, citation counts
 *  - Filter tabs: All / Journal / Preprint
 *  - Sort: Date (newest first) or Citations (highest first)
 *  - Live abstract accordion — fetched from Crossref public API on demand
 *  - DOI quick-link  ·  "Request Full Text" mailto shortcut
 *  - Citation count badge  ·  Gold left-rule on flagship (highest-cited) paper
 *  - Smooth Vue <Transition> on abstract panels
 *
 * To update citation counts: edit the `citations` field below and rebuild.
 * To add a publication: prepend to the array (sort is handled reactively).
 */
import { ref, computed } from 'vue'

// ── Publication data ─────────────────────────────────────────────────────────
// Ordered arbitrarily; reactive sort handles display order.
// Citation counts as of mid-2026 per Google Scholar.
const publications = [
  // ── 2026 ─────────────────────────────────────────────────────────────────
  {
    title: 'Dielectric shells as resonant mode tuners: unlocking superior visible-spectrum photon capture in plasmonic perovskite solar cells',
    authors: 'Mahmood M., et al.',
    venue: 'Journal of Materials Chemistry A',
    year: 2026,
    doi: '10.1039/D5TA08034G',
    link: 'https://doi.org/10.1039/D5TA08034G',
    pubLink: 'https://pubs.rsc.org/en/content/articlelanding/2026/ta/d5ta08034g',
    citations: 0,
    category: 'journal',
  },
  {
    title: 'Optimizing amorphous BaTiO₃ as an electron transport layer: A study of competing optical and electronic properties under low-power sputtering',
    authors: 'Mahmood M., Islam M.T., Alawad D.M.A., Alenezi A.M., Alkhrijah Y., Alam M.N.E., et al.',
    venue: 'Solar Energy',
    year: 2026,
    doi: '10.1016/j.solener.2025.114148',
    link: 'https://doi.org/10.1016/j.solener.2025.114148',
    pubLink: 'https://www.sciencedirect.com/science/article/abs/pii/S0038092X25009119',
    citations: 0,
    category: 'journal',
  },
  // ── 2025 ─────────────────────────────────────────────────────────────────
  {
    title: 'Superiority of Strontium-Doped Barium Titanate as an Electron Transport for Perovskite Solar Cells for Enhanced Efficiency and Thermal Stability',
    authors: 'Mahmood M., Islam M.T., Islam M.S., Sultan S.M., Noor K., Islam M.A., Sopian K., et al.',
    venue: 'Transactions of Tianjin University',
    year: 2025,
    doi: '10.1007/s12209-024-00423-z',
    link: 'https://doi.org/10.1007/s12209-024-00423-z',
    pubLink: 'https://link.springer.com/article/10.1007/s12209-024-00423-z',
    citations: 4,
    category: 'journal',
  },
  {
    title: 'Flow reactor-assisted hot injection method for the synthesis of high-quality cesium bismuth iodide ink',
    authors: 'Shaikh G.U.A., Azmi F.F.A., Sadek M.S., Zulhafizhazuan W., Mosabbir A.S.M., Mahmood M., et al.',
    venue: 'Hyperfine Interactions (Springer)',
    year: 2025,
    doi: '10.1007/s10751-025-02248-1',
    link: 'https://doi.org/10.1007/s10751-025-02248-1',
    pubLink: 'https://link.springer.com/article/10.1007/s10751-025-02248-1',
    citations: 3,
    category: 'journal',
  },
  {
    title: 'Integrated virus detection and optical trapping with a plasmonic bowtie nanoantenna: Performance in scattering biological media',
    authors: 'Noor K., Islam M.T., Alawad M.A., Mahmood M., Kirawanich P., Alkhrijah Y., et al.',
    venue: 'Research Square (Preprint)',
    year: 2025,
    doi: '10.21203/rs.3.rs-6874110/v1',
    link: 'https://doi.org/10.21203/rs.3.rs-6874110/v1',
    pubLink: 'https://www.researchsquare.com/article/rs-6874110/v1',
    citations: 1,
    category: 'preprint',
  },
  // ── 2024 ─────────────────────────────────────────────────────────────────
  {
    title: 'Advancing perovskite solar cells: Unveiling the superior efficiency of copper-doped Strontium Titanate as a novel ETL',
    authors: 'Mahmood M., Islam M.T., Sadek M.S., Noor K., Baharuddin M.H.B., Ibrahim M., et al.',
    venue: 'Solar Energy',
    year: 2024,
    doi: '10.1016/j.solener.2024.112806',
    link: 'https://doi.org/10.1016/j.solener.2024.112806',
    pubLink: 'https://www.sciencedirect.com/science/article/abs/pii/S0038092X24005012',
    citations: 33,
    category: 'journal',
    highlight: true, // flagship — most-cited paper
  },
  {
    title: 'Metal-doped perovskite oxide Ba(1−x)Sr(x)TiO₃ as electron transport layer for enhanced photovoltaic performance: An FDTD study',
    authors: 'Mahmood M., Sobayel K., Noor K., Sapeli M.M.I., Hossain M.M., Alam M.N.E., et al.',
    venue: 'Solar Energy',
    year: 2024,
    doi: '10.1016/j.solener.2024.112987',
    link: 'https://doi.org/10.1016/j.solener.2024.112987',
    pubLink: 'https://www.sciencedirect.com/science/article/abs/pii/S0038092X24006820',
    citations: 8,
    category: 'journal',
  },
  {
    title: 'Optimizing lead-free Cs₂AgBiBr₆ double perovskite solar cells: insights from SCAPS and FDTD simulations',
    authors: 'Mosabbir A.S.M., Sadek M.S., Mahmood M., Hosain M.M., Sepeai S., et al.',
    venue: 'Sustainable Energy & Fuels',
    year: 2024,
    doi: '10.1039/D4SE00958D',
    link: 'https://doi.org/10.1039/D4SE00958D',
    pubLink: 'https://pubs.rsc.org/en/content/articlelanding/2024/se/d4se00958d',
    citations: 17,
    category: 'journal',
  },
  {
    title: 'Exploration of ZnO:SiC composite material for photovoltaic applications',
    authors: 'Mosabbir A.S.M., Sadek M.S., Mahmood M., Sultan S.M., Alshammari F., et al.',
    venue: 'Hyperfine Interactions (Springer)',
    year: 2024,
    doi: '10.1007/s10751-024-02223-2',
    link: 'https://doi.org/10.1007/s10751-024-02223-2',
    pubLink: 'https://link.springer.com/article/10.1007/s10751-024-02223-2',
    citations: 1,
    category: 'journal',
  },
]

// ── State ────────────────────────────────────────────────────────────────────
const currentFilter = ref('all')
const currentSort   = ref('year')
const abstracts     = ref({})  // doi → { open, text, loading, error }

// ── Computed display list ────────────────────────────────────────────────────
const displayed = computed(() => {
  const list = currentFilter.value === 'all'
    ? [...publications]
    : publications.filter(p => p.category === currentFilter.value)

  return list.sort((a, b) =>
    currentSort.value === 'citations'
      ? b.citations - a.citations
      : b.year - a.year || b.citations - a.citations  // stable: year then citations
  )
})

// ── Filter counts ────────────────────────────────────────────────────────────
const counts = {
  all:        publications.length,
  journal:    publications.filter(p => p.category === 'journal').length,
  preprint:   publications.filter(p => p.category === 'preprint').length,
  conference: publications.filter(p => p.category === 'conference').length,
}

// ── Abstract accordion ───────────────────────────────────────────────────────
function getState(doi) {
  if (!abstracts.value[doi])
    abstracts.value[doi] = { open: false, text: null, loading: false, error: false }
  return abstracts.value[doi]
}

async function toggleAbstract(pub) {
  const s = getState(pub.doi)
  s.open = !s.open
  if (!s.open || s.text !== null || s.loading) return

  s.loading = true
  s.error   = false
  try {
    const res  = await fetch(`https://api.crossref.org/works/${pub.doi}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    let ab = data.message?.abstract ?? ''
    ab = ab.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    s.text  = ab || null
    s.error = !ab
  } catch {
    s.error = true
  } finally {
    s.loading = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const REQUEST_EMAIL = 'p129271@siswa.ukm.edu.my'
const mailto = (title) =>
  `mailto:${REQUEST_EMAIL}?subject=${encodeURIComponent('Full Text Request: ' + title)}`

const LABELS = {
  journal:    'Journal Article',
  preprint:   'Preprint',
  conference: 'Conference',
  thesis:     'Thesis',
}
</script>

<template>
  <!-- ── Controls ──────────────────────────────────────────────────────────── -->
  <div class="pub-controls">
    <div class="pub-filters" role="group" aria-label="Filter publications by type">
      <button
        v-for="cat in ['all', 'journal', 'preprint']"
        :key="cat"
        class="pub-filter-btn"
        :class="{ active: currentFilter === cat }"
        @click="currentFilter = cat"
      >
        {{ cat === 'all' ? 'All' : LABELS[cat] }}
        <span class="filter-count">{{ counts[cat] }}</span>
      </button>
    </div>

    <div class="pub-sort">
      <label for="pub-sort-sel">Sort&nbsp;by</label>
      <select id="pub-sort-sel" v-model="currentSort">
        <option value="year">Date (newest)</option>
        <option value="citations">Citations (highest)</option>
      </select>
    </div>
  </div>

  <!-- ── Publication list ───────────────────────────────────────────────────── -->
  <ul class="pub-list">
    <li
      v-for="pub in displayed"
      :key="pub.doi"
      class="pub-item"
      :class="{ 'pub-item--highlight': pub.highlight }"
    >
      <!-- Meta row -->
      <div class="pub-meta-row">
        <span class="pub-badge" :class="pub.category">{{ LABELS[pub.category] }}</span>
        <span class="pub-year">{{ pub.year }}</span>
        <span v-if="pub.citations > 0" class="pub-citations">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
          </svg>
          {{ pub.citations }} citation{{ pub.citations !== 1 ? 's' : '' }}
        </span>
      </div>

      <!-- Title ──────────────────────────────────────────────── -->
      <h3 class="pub-title">
        <a :href="pub.link" target="_blank" rel="noopener noreferrer">{{ pub.title }}</a>
      </h3>

      <!-- Authors & venue ────────────────────────────────────── -->
      <p class="pub-authors">{{ pub.authors }}</p>
      <p class="pub-venue"><em>{{ pub.venue }}</em></p>

      <!-- Action buttons ─────────────────────────────────────── -->
      <div class="pub-actions">
        <button
          class="pub-action-btn"
          :class="{ active: getState(pub.doi).open }"
          :aria-expanded="String(getState(pub.doi).open)"
          @click="toggleAbstract(pub)"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          {{ getState(pub.doi).open ? 'Hide Abstract' : 'Abstract' }}
        </button>

        <a :href="pub.pubLink" target="_blank" rel="noopener noreferrer" class="pub-action-btn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          Publisher Page
        </a>

        <a :href="`https://doi.org/${pub.doi}`" target="_blank" rel="noopener noreferrer" class="pub-action-btn">
          DOI ↗
        </a>

        <a :href="mailto(pub.title)" class="pub-action-btn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            <polyline points="22,6 12,13 2,6"/>
          </svg>
          Request Full Text
        </a>
      </div>

      <!-- Abstract accordion ─────────────────────────────────── -->
      <Transition name="abstract-slide">
        <div v-if="getState(pub.doi).open" class="pub-abstract">
          <p v-if="getState(pub.doi).loading" class="pub-abstract-status">
            Fetching abstract from Crossref…
          </p>
          <p v-else-if="getState(pub.doi).error" class="pub-abstract-status pub-abstract-error">
            Abstract not indexed in Crossref.&ensp;
            <a :href="pub.pubLink" target="_blank" rel="noopener">View on publisher site</a>
            or
            <a :href="mailto(pub.title)">request the full text</a>.
          </p>
          <p v-else class="pub-abstract-text">{{ getState(pub.doi).text }}</p>
        </div>
      </Transition>
    </li>
  </ul>

  <p v-if="displayed.length === 0" class="pub-empty">
    No publications match the current filter.
  </p>
</template>

<style scoped>
/* ── Controls ───────────────────────────────────────────────────────────────── */
.pub-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 28px;
}
.pub-filters { display: flex; gap: 8px; flex-wrap: wrap; }

.pub-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  font-family: var(--vp-font-family-base);
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}
.pub-filter-btn:hover        { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); }
.pub-filter-btn.active       { background: var(--vp-c-brand-soft); border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); font-weight: 600; }

.filter-count {
  display: inline-block;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  border-radius: 10px;
  font-size: 0.75rem;
  padding: 0 7px;
  line-height: 1.6;
  transition: background 0.15s, color 0.15s;
}
.pub-filter-btn.active .filter-count { background: var(--vp-c-brand-soft); color: var(--vp-c-brand-1); }

.pub-sort { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; color: var(--vp-c-text-2); }
.pub-sort select {
  padding: 5px 28px 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.85rem;
  font-family: var(--vp-font-family-base);
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='gray' stroke-width='2'%3e%3cpolyline points='6 9 12 15 18 9'/%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 8px center;
  background-size: 14px;
}
.pub-sort select:focus { outline: none; border-color: var(--vp-c-brand-1); }

/* ── List ───────────────────────────────────────────────────────────────────── */
.pub-list  { list-style: none; margin: 0; padding: 0; }

.pub-item {
  padding: 22px 0;
  border-bottom: 1px solid var(--vp-c-divider);
}
.pub-item:first-child { padding-top: 4px; }

.pub-item--highlight {
  border-left: 3px solid var(--accent-gold, #b98b2e);
  padding-left: 16px;
}

/* Meta row */
.pub-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 7px;
}
.pub-year {
  font-family: var(--vp-font-family-mono);
  font-size: 0.82rem;
  color: var(--vp-c-text-2);
}
.pub-citations {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
  margin-left: auto;
}

/* Title */
.pub-title { margin: 0 0 5px; font-size: 1.02rem; font-weight: 600; line-height: 1.45; border: none; padding: 0; }
.pub-title a { color: var(--vp-c-text-1); text-decoration: none; border-bottom: 1px solid transparent; transition: color 0.15s, border-color 0.15s; }
.pub-title a:hover { color: var(--vp-c-brand-1); border-bottom-color: var(--vp-c-brand-1); }

/* Authors & venue */
.pub-authors { margin: 0; font-size: 0.88rem; color: var(--vp-c-text-2); line-height: 1.5; }
.pub-venue   { margin: 2px 0 10px; font-size: 0.86rem; color: var(--vp-c-text-2); }

/* Action buttons */
.pub-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
.pub-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 5px;
  border: 1px solid var(--vp-c-divider);
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 0.8rem;
  font-family: var(--vp-font-family-base);
  cursor: pointer;
  text-decoration: none;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}
.pub-action-btn:hover,
.pub-action-btn.active { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }

/* Abstract panel */
.pub-abstract {
  margin-top: 14px;
  padding: 14px 16px;
  border-radius: 6px;
  background: var(--vp-c-default-soft);
  border-left: 3px solid var(--vp-c-brand-soft);
  font-size: 0.88rem;
  line-height: 1.72;
  color: var(--vp-c-text-1);
  overflow: hidden;
}
.pub-abstract-status { margin: 0; color: var(--vp-c-text-2); }
.pub-abstract-error a { color: var(--vp-c-brand-1); }
.pub-abstract-text    { margin: 0; }

/* Slide transition */
.abstract-slide-enter-active,
.abstract-slide-leave-active { transition: opacity 0.22s ease, max-height 0.3s ease; max-height: 600px; }
.abstract-slide-enter-from,
.abstract-slide-leave-to     { opacity: 0; max-height: 0; }

/* Empty state */
.pub-empty { text-align: center; color: var(--vp-c-text-2); padding: 32px 0; font-size: 0.9rem; }
</style>
