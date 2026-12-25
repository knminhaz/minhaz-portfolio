<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ series: { year: number; citations: number }[] }>()

const WIDTH = 640
const HEIGHT = 200
const PAD = { top: 16, right: 8, bottom: 28, left: 36 }
const hovered = ref<number | null>(null)

const max = computed(() => Math.max(1, ...props.series.map((point) => point.citations)))
const ticks = computed(() => {
  const step = Math.max(1, Math.ceil(max.value / 4 / 5) * 5)
  const top = Math.ceil(max.value / step) * step
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, index) => index * step)
})
const scaleTop = computed(() => ticks.value.at(-1) || 1)
const plotW = WIDTH - PAD.left - PAD.right
const plotH = HEIGHT - PAD.top - PAD.bottom

const bars = computed(() => {
  const slot = plotW / props.series.length
  const width = Math.min(44, slot - 2 * 2 - slot * 0.3)
  return props.series.map((point, index) => {
    const height = (point.citations / scaleTop.value) * plotH
    return {
      ...point,
      x: PAD.left + slot * index + (slot - width) / 2,
      slotX: PAD.left + slot * index,
      slot,
      width,
      height,
      y: PAD.top + plotH - height,
    }
  })
})

const y = (value: number) => PAD.top + plotH - (value / scaleTop.value) * plotH
// A bar with rounded data-end and a square baseline.
function barPath(bar: { x: number; y: number; width: number; height: number }) {
  if (bar.height <= 0) return ''
  const r = Math.min(4, bar.width / 2, bar.height)
  const { x, y: top, width, height } = bar
  const base = top + height
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${base}Z`
}
</script>

<template>
  <figure v-if="series.length" class="citation-chart">
    <figcaption class="citation-chart-caption">
      <span class="label">Citations per year</span>
      <!-- Scholar's yearly bars can sum to slightly less than the profile total (undated citations), so no sum is shown. -->
      <span class="muted small">{{ series[0].year }}–{{ series.at(-1)?.year }}, Google Scholar</span>
    </figcaption>
    <div class="citation-chart-plot">
      <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" :aria-label="`Bar chart of citations per year from ${series[0].year} to ${series.at(-1)?.year}`" @mouseleave="hovered = null">
        <g class="chart-grid" aria-hidden="true">
          <template v-for="tick in ticks" :key="tick">
            <line :x1="PAD.left" :x2="WIDTH - PAD.right" :y1="y(tick)" :y2="y(tick)" />
            <text :x="PAD.left - 8" :y="y(tick)" dy="0.32em" text-anchor="end">{{ tick }}</text>
          </template>
        </g>
        <g v-for="(bar, index) in bars" :key="bar.year">
          <path class="chart-bar" :class="{ dim: hovered !== null && hovered !== index }" :d="barPath(bar)" />
          <text class="chart-axis" :x="bar.slotX + bar.slot / 2" :y="HEIGHT - 8" text-anchor="middle">{{ bar.year }}</text>
          <rect class="chart-hit" :x="bar.slotX" :y="PAD.top" :width="bar.slot" :height="plotH" @mouseenter="hovered = index" />
        </g>
      </svg>
      <div
        v-if="hovered !== null"
        class="chart-tooltip"
        :style="{ left: `${((bars[hovered].slotX + bars[hovered].slot / 2) / WIDTH) * 100}%`, top: `${(bars[hovered].y / HEIGHT) * 100}%` }"
        aria-hidden="true"
      >
        <strong>{{ bars[hovered].citations }}</strong> citations in {{ bars[hovered].year }}
      </div>
    </div>
    <details class="chart-table">
      <summary>Show as table</summary>
      <table>
        <thead><tr><th scope="col">Year</th><th scope="col">Citations</th></tr></thead>
        <tbody><tr v-for="point in series" :key="point.year"><td>{{ point.year }}</td><td>{{ point.citations }}</td></tr></tbody>
      </table>
    </details>
  </figure>
</template>
