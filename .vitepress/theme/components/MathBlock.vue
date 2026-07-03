<script setup>
/**
 * MathBlock.vue
 * Renders a LaTeX formula using KaTeX on the client.
 * Shows a plain-text fallback during SSR and before KaTeX loads.
 *
 * Usage: <MathBlock formula="\text{PCE} = \frac{...}{...}" />
 */
import { ref, onMounted } from 'vue'

const props = defineProps({
  formula:  { type: String, required: true },
  display:  { type: Boolean, default: true },
  fallback: { type: String, default: '' },     // plain-text shown during SSR
})

const rendered = ref('')   // empty until KaTeX loads
const failed   = ref(false)

onMounted(async () => {
  try {
    const katex = await import('katex')
    // KaTeX CSS — loaded once; duplicate <link> tags are ignored by browser
    if (!document.getElementById('katex-css')) {
      const link  = document.createElement('link')
      link.id     = 'katex-css'
      link.rel    = 'stylesheet'
      link.href   = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'
      document.head.appendChild(link)
    }
    rendered.value = katex.default.renderToString(props.formula, {
      displayMode:  props.display,
      throwOnError: false,
      strict:       false,
    })
  } catch {
    failed.value = true
  }
})
</script>

<template>
  <!-- KaTeX rendered output -->
  <div v-if="rendered" v-html="rendered" class="math-block" />

  <!-- SSR / pre-load fallback: HTML fraction (always readable) -->
  <div v-else class="math-block math-fallback" aria-hidden="false">
    <slot>
      <!-- Default fallback for PCE equation if no slot content provided -->
      <span class="mf-wrap">
        PCE&nbsp;=&nbsp;
        <span class="mf-frac">
          <span class="mf-num">V<sub>oc</sub>&thinsp;·&thinsp;J<sub>sc</sub>&thinsp;·&thinsp;FF</span>
          <span class="mf-den">P<sub>in</sub></span>
        </span>
        &nbsp;×&nbsp;100%
      </span>
    </slot>
  </div>
</template>

<style scoped>
.math-block {
  font-size: 1.05rem;
  text-align: center;
  color: var(--text-1);
}
/* HTML fraction fallback */
.math-fallback { font-size: 1rem; }
.mf-wrap  { display: inline-flex; align-items: center; gap: 4px; }
.mf-frac  {
  display: inline-flex; flex-direction: column; align-items: center;
  vertical-align: middle; margin: 0 3px;
  font-size: .95em;
}
.mf-num {
  border-bottom: 1.5px solid var(--text-2);
  padding: 0 6px 3px;
  color: var(--text-1);
}
.mf-den { padding: 3px 6px 0; color: var(--text-1); }
</style>
