<script setup lang="ts">
// Schematic, generated line diagrams for research themes: no journal figures are reproduced.
defineProps<{ kind: string }>()

const rings = Array.from({ length: 12 }, (_, index) => ({ x: 46 + (index % 6) * 30, y: 34 + Math.floor(index / 6) * 34 }))
const lattice = Array.from({ length: 15 }, (_, index) => ({ x: 52 + (index % 5) * 34, y: 26 + Math.floor(index / 5) * 34 }))
const cones = Array.from({ length: 8 }, (_, index) => 30 + index * 24)
</script>

<template>
  <svg class="research-diagram" viewBox="0 0 240 120" aria-hidden="true" focusable="false">
    <!-- Thin-film device stack with incoming light -->
    <g v-if="kind === 'layers'">
      <path class="dg-accent" d="M58 10 70 30M84 6l8 24M110 6l4 24" />
      <rect class="dg-soft" x="40" y="34" width="160" height="14" rx="2" />
      <rect class="dg-fill" x="40" y="50" width="160" height="12" rx="2" />
      <rect class="dg-strong" x="40" y="64" width="160" height="22" rx="2" />
      <rect class="dg-fill" x="40" y="88" width="160" height="10" rx="2" />
      <rect class="dg-soft" x="40" y="100" width="160" height="10" rx="2" />
      <text x="206" y="59" class="dg-label">ETL</text>
      <text x="206" y="79" class="dg-label">absorber</text>
    </g>

    <!-- Core–shell plasmonic particle with field lobes -->
    <g v-else-if="kind === 'nanoparticle'">
      <path class="dg-line dg-dash" d="M20 60c20-26 40 26 60 0s40 26 60 0 40 26 60 0" />
      <ellipse class="dg-glow" cx="120" cy="60" rx="64" ry="34" />
      <circle class="dg-soft" cx="120" cy="60" r="30" />
      <circle class="dg-strong" cx="120" cy="60" r="18" />
      <path class="dg-accent" d="M80 60h-14M174 60h-14M120 22v-10M120 108v-10" />
    </g>

    <!-- Array of split-ring resonators -->
    <g v-else-if="kind === 'metasurface'">
      <rect class="dg-soft" x="22" y="14" width="196" height="92" rx="4" />
      <g v-for="(ring, index) in rings" :key="index">
        <path :class="index % 3 === 1 ? 'dg-accent' : 'dg-line'" :d="`M${ring.x + 6} ${ring.y - 9}A11 11 0 1 0 ${ring.x + 10} ${ring.y + 4}`" />
      </g>
    </g>

    <!-- Corner-sharing octahedra of a double perovskite -->
    <g v-else-if="kind === 'lattice'">
      <g v-for="(node, index) in lattice" :key="index">
        <path :class="(index + Math.floor(index / 5)) % 2 ? 'dg-fill' : 'dg-strong'" :d="`M${node.x} ${node.y - 14}l14 14-14 14-14-14z`" />
      </g>
      <g v-for="(node, index) in lattice.slice(0, 10)" :key="`a${index}`">
        <circle class="dg-dot" :cx="node.x + 17" :cy="node.y + 17" r="3" />
      </g>
    </g>

    <!-- Moth-eye cone array trapping light -->
    <g v-else-if="kind === 'waves'">
      <path class="dg-accent" d="M40 8l20 40M96 8l-12 40M150 8l18 40" />
      <path class="dg-line dg-dash" d="M60 48l20 22M84 48l-8 26" />
      <path v-for="x in cones" :key="x" class="dg-fill" :d="`M${x} 78l12-30 12 30z`" />
      <rect class="dg-strong" x="30" y="78" width="192" height="18" rx="2" />
      <rect class="dg-soft" x="30" y="98" width="192" height="12" rx="2" />
    </g>

    <!-- Coupled optical → electrical → thermal simulation -->
    <g v-else-if="kind === 'pipeline'">
      <rect class="dg-fill" x="14" y="38" width="56" height="44" rx="6" />
      <rect class="dg-strong" x="92" y="38" width="56" height="44" rx="6" />
      <rect class="dg-soft" x="170" y="38" width="56" height="44" rx="6" />
      <path class="dg-accent" d="M72 60h16m-5-5 5 5-5 5M150 60h16m-5-5 5 5-5 5" />
      <path class="dg-line dg-dash" d="M198 84v14H42V84" />
      <text x="42" y="64" class="dg-label" text-anchor="middle">optical</text>
      <text x="120" y="64" class="dg-label dg-label-invert" text-anchor="middle">electrical</text>
      <text x="198" y="64" class="dg-label" text-anchor="middle">thermal</text>
    </g>

    <!-- Fallback: abstract spectrum -->
    <g v-else>
      <path class="dg-line" d="M20 96h200M20 96V20" />
      <path class="dg-accent" d="M24 92c30 0 40-60 70-60s30 40 56 40 40-30 66-34" />
    </g>
  </svg>
</template>
