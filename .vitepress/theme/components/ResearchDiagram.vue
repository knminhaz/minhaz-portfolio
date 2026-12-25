<script setup lang="ts">
// Labelled schematics for the research themes, drawn from the physics of each topic
// (device stacks, crystal structure, resonator geometry, simulation workflow).
// One shared viewBox, palette, label size and arrow style keep them consistent.
// No published journal figure is reproduced.
import { computed } from 'vue'

const props = defineProps<{ kind: string }>()

const CAPTIONS: Record<string, string> = {
  layers: 'Schematic: n–i–p perovskite cell with an oxide electron-transport layer; light enters through the glass.',
  nanoparticle: 'Schematic: (a) metal core with a dielectric shell in the absorber, near-field lobes along E; (b) Au bowtie nanoantenna with a gap hot-spot.',
  metasurface: 'Schematic: (a) VO₂ pixel array with voltage-set emissivity in the long-wave infrared; (b) asymmetric split-ring unit cell on graphene (THz).',
  lattice: 'Schematic: Cs₂AgBiBr₆ viewed along [001]: rock-salt ordered AgBr₆ and BiBr₆ octahedra share corners, with Cs⁺ in the cavities.',
  waves: 'Schematic: moth-eye texture with a sub-wavelength period; the graded refractive index suppresses front-surface reflection.',
  pipeline: 'Schematic: coupled optical → electrical → thermal simulation, run from one Python-managed device state.',
}
const caption = computed(() => CAPTIONS[props.kind] ?? '')

/** Open arrowhead at (x2, y2) pointing away from (x1, y1). */
function head(x1: number, y1: number, x2: number, y2: number, size = 4.5) {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const left = [x2 - size * Math.cos(angle - 0.45), y2 - size * Math.sin(angle - 0.45)]
  const right = [x2 - size * Math.cos(angle + 0.45), y2 - size * Math.sin(angle + 0.45)]
  return `M${left[0].toFixed(1)} ${left[1].toFixed(1)}L${x2} ${y2}L${right[0].toFixed(1)} ${right[1].toFixed(1)}`
}

/** Straight line with an arrowhead at (x2, y2). */
function arrow(x1: number, y1: number, x2: number, y2: number, size = 4.5) {
  return `M${x1} ${y1}L${x2} ${y2}${head(x1, y1, x2, y2, size)}`
}

// n–i–p stack, top to bottom: [label, class, y, height]
const STACK: [string, string, number, number][] = [
  ['Au back contact', 'mat-au', 16, 10],
  ['Hole-transport layer', 'mat-htl', 26, 16],
  ['Perovskite absorber', 'mat-pvk', 42, 38],
  ['Oxide ETL (BaTiO₃-based)', 'mat-etl', 80, 12],
  ['FTO front contact', 'mat-tco', 92, 9],
  ['Glass', 'mat-glass', 101, 21],
]

// Cs2AgBiBr6 [001] projection: corner-sharing octahedra on a square grid.
const S = 30
const X0 = 30
const Y0 = 36
const octahedra = Array.from({ length: 28 }, (_, index) => {
  const i = index % 7
  const j = Math.floor(index / 7)
  return { x: X0 + i * S, y: Y0 + j * S, ag: (i + j) % 2 === 0 }
})
const cesium = Array.from({ length: 18 }, (_, index) => ({ x: X0 + S / 2 + (index % 6) * S, y: Y0 + S / 2 + Math.floor(index / 6) * S }))
const bromide = [
  ...Array.from({ length: 32 }, (_, index) => ({ x: X0 - S / 2 + (index % 8) * S, y: Y0 + Math.floor(index / 8) * S })),
  ...Array.from({ length: 35 }, (_, index) => ({ x: X0 + (index % 7) * S, y: Y0 - S / 2 + Math.floor(index / 7) * S })),
]

// VO2 pixel emissivity levels (fill opacity) — a programmed grayscale pattern.
const EMISSIVITY = [
  [0.15, 0.45, 0.85, 0.3],
  [0.6, 0.25, 0.5, 0.95],
  [0.35, 0.75, 0.2, 0.55],
]
const pixels = EMISSIVITY.flatMap((row, r) => row.map((level, c) => ({ x: 34 + c * 30, y: 40 + r * 26, level })))
const pixelRows = [50, 76, 102]

// Graphene honeycomb (pointy-top hexagons, side 6) behind the split ring.
const HEX = 6
const honeycomb = (() => {
  const w = Math.sqrt(3) * HEX
  const parts: string[] = []
  for (let row = 0; row < 14; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const cx = 190 + col * w + (row % 2 ? w / 2 : 0)
      const cy = 24 + row * 1.5 * HEX
      const points = Array.from({ length: 6 }, (_, k) => {
        const angle = (Math.PI / 3) * k + Math.PI / 6
        return `${(cx + HEX * Math.cos(angle)).toFixed(1)} ${(cy + HEX * Math.sin(angle)).toFixed(1)}`
      })
      parts.push(`M${points.join('L')}Z`)
    }
  }
  return parts.join('')
})()

const cones = Array.from({ length: 14 }, (_, index) => 16 + index * 16)
const indexSteps = [0.08, 0.22, 0.4, 0.62, 0.85]
</script>

<template>
  <figure class="research-figure">
    <svg class="research-diagram" viewBox="0 0 320 160" role="img" :aria-label="caption" focusable="false">
      <!-- 1. n–i–p perovskite solar cell with oxide ETL -->
      <g v-if="kind === 'layers'">
        <template v-for="[label, cls, y, h] in STACK" :key="label">
          <rect :class="['dg-layer', cls]" x="20" :y="y" width="128" :height="h" />
          <path class="dg-leader" :d="`M148 ${y + h / 2}H158`" />
          <text class="dg-label" :class="{ 'dg-label-strong': cls === 'mat-etl' }" x="162" :y="y + h / 2" dy="0.35em">{{ label }}</text>
        </template>
        <path class="dg-carrier-e" :d="arrow(56, 50, 56, 76)" />
        <text class="dg-on-dark" x="62" y="66">e⁻ → ETL</text>
        <path class="dg-carrier-h" :d="arrow(118, 74, 118, 46)" />
        <text class="dg-on-dark" x="124" y="58">h⁺</text>
        <path v-for="x in [44, 84, 124]" :key="x" class="dg-ray" :d="arrow(x, 154, x, 126)" />
        <text class="dg-label" x="131" y="148">hν</text>
      </g>

      <!-- 2. Plasmonics: core–shell particle in absorber, and a bowtie nanoantenna -->
      <g v-else-if="kind === 'nanoparticle'">
        <text class="dg-panel" x="6" y="12">a</text>
        <rect class="dg-layer mat-pvk" x="14" y="34" width="152" height="92" />
        <path v-for="x in [48, 90, 132]" :key="x" class="dg-ray" :d="arrow(x, 6, x, 30)" />
        <text class="dg-label" x="138" y="16">hν</text>
        <path class="dg-line" :d="arrow(22, 22, 40, 22, 3.5) + arrow(40, 22, 22, 22, 3.5)" />
        <text class="dg-label dg-label-italic" x="26" y="16">E</text>
        <!-- |E| enhancement contours at the poles along the polarisation -->
        <g v-for="side in [-1, 1]" :key="side">
          <ellipse class="dg-contour" :cx="90 + side * 30" cy="80" rx="12" ry="17" />
          <ellipse class="dg-contour" :cx="90 + side * 28" cy="80" rx="7" ry="11" />
          <ellipse class="dg-hotspot" :cx="90 + side * 27" cy="80" rx="3.5" ry="6" />
        </g>
        <circle class="dg-layer mat-shell" cx="90" cy="80" r="24" />
        <circle class="dg-layer mat-au" cx="90" cy="80" r="13" />
        <path class="dg-leader-light" d="M96 72L118 46" />
        <text class="dg-on-dark" x="120" y="44">metal core</text>
        <path class="dg-leader-light" d="M104 98L124 112" />
        <text class="dg-on-dark" x="104" y="118">dielectric shell</text>
        <text class="dg-on-dark" x="20" y="120">perovskite</text>

        <text class="dg-panel" x="178" y="12">b</text>
        <rect class="dg-layer mat-substrate" x="184" y="36" width="116" height="80" />
        <path class="dg-layer mat-au" d="M196 48L196 104L239 76Z" />
        <path class="dg-layer mat-au" d="M288 48L288 104L245 76Z" />
        <circle class="dg-hotspot" cx="242" cy="76" r="8" />
        <circle class="dg-hotspot-core" cx="242" cy="76" r="2.5" />
        <path class="dg-leader" d="M242 68V30" />
        <text class="dg-label" x="242" y="24" text-anchor="middle">gap hot-spot</text>
        <text class="dg-label" x="242" y="132" text-anchor="middle">Au bowtie (top view)</text>
      </g>

      <!-- 3. Reconfigurable metasurfaces: VO2 pixel array and asymmetric split ring -->
      <g v-else-if="kind === 'metasurface'">
        <text class="dg-panel" x="6" y="12">a</text>
        <rect class="dg-layer mat-substrate" x="12" y="32" width="146" height="90" />
        <!-- row address lines from a voltage bus: each pixel's VO2 state sets its emissivity -->
        <path class="dg-wire" :d="`M22 ${pixelRows[0]}V${pixelRows[2]}` + pixelRows.map((y) => `M22 ${y}H150`).join('')" />
        <circle class="dg-source" cx="22" cy="40" r="5.5" />
        <text class="dg-label dg-small" x="22" y="40" dy="0.35em" text-anchor="middle">V</text>
        <rect v-for="(pixel, index) in pixels" :key="index" class="dg-pixel" :x="pixel.x" :y="pixel.y" width="22" height="20" :style="{ fillOpacity: pixel.level }" />
        <path v-for="(pixel, index) in pixels.slice(0, 4)" :key="`ir${index}`" class="dg-ray" :style="{ strokeOpacity: 0.25 + pixel.level * 0.75 }"
              :d="`M${pixel.x + 11} 34q3 -3 0 -6q-3 -3 0 -6q3 -3 0 -6V14` + head(pixel.x + 11, 18, pixel.x + 11, 13, 3.5)" />
        <text class="dg-label" x="60" y="10" text-anchor="middle">LWIR emission ∝ ε</text>
        <rect class="dg-pixel" x="14" y="130" width="9" height="9" style="fill-opacity: 0.15" />
        <text class="dg-label dg-small" x="26" y="135" dy="0.35em">low ε</text>
        <rect class="dg-pixel" x="62" y="130" width="9" height="9" style="fill-opacity: 0.95" />
        <text class="dg-label dg-small" x="74" y="135" dy="0.35em">high ε (set by voltage)</text>

        <text class="dg-panel" x="178" y="12">b</text>
        <defs><clipPath id="dg-graphene-cell"><rect x="190" y="24" width="110" height="110" /></clipPath></defs>
        <rect class="dg-layer mat-graphene" x="190" y="24" width="110" height="110" />
        <path class="dg-honeycomb" :d="honeycomb" clip-path="url(#dg-graphene-cell)" />
        <rect class="dg-tag" x="193" y="27" width="38" height="11" rx="2" />
        <text class="dg-label dg-small" x="196" y="35">graphene</text>
        <!-- unequal arcs (200° and 110°) with unequal gaps break the mirror symmetry -->
        <path class="dg-ring" d="M242.4 51.1A30 30 0 1 0 257.7 108.2" />
        <path class="dg-ring" d="M252.8 52A30 30 0 0 1 269.6 98.2" />
        <text class="dg-label" x="245" y="150" text-anchor="middle">Au asymmetric split ring</text>
      </g>

      <!-- 4. Cs2AgBiBr6 double perovskite, [001] projection -->
      <g v-else-if="kind === 'lattice'">
        <g v-for="(o, index) in octahedra" :key="index">
          <path :class="['dg-octahedron', o.ag ? 'mat-ag' : 'mat-bi']" :d="`M${o.x} ${o.y - 15}L${o.x + 15} ${o.y}L${o.x} ${o.y + 15}L${o.x - 15} ${o.y}Z`" />
          <path class="dg-octahedron-edge" :d="`M${o.x - 15} ${o.y}L${o.x + 15} ${o.y}M${o.x} ${o.y - 15}L${o.x} ${o.y + 15}`" />
        </g>
        <circle v-for="(atom, index) in cesium" :key="`cs${index}`" class="atom-cs" :cx="atom.x" :cy="atom.y" r="5" />
        <circle v-for="(atom, index) in bromide" :key="`br${index}`" class="atom-br" :cx="atom.x" :cy="atom.y" r="2.2" />
        <path class="dg-octahedron mat-ag" d="M250 32l7 7-7 7-7-7z" />
        <text class="dg-label" x="262" y="39" dy="0.35em">AgBr₆</text>
        <path class="dg-octahedron mat-bi" d="M250 56l7 7-7 7-7-7z" />
        <text class="dg-label" x="262" y="63" dy="0.35em">BiBr₆</text>
        <circle class="atom-cs" cx="250" cy="87" r="5" />
        <text class="dg-label" x="262" y="87" dy="0.35em">Cs⁺</text>
        <circle class="atom-br" cx="250" cy="109" r="2.6" />
        <text class="dg-label" x="262" y="109" dy="0.35em">Br⁻</text>
      </g>

      <!-- 5. Moth-eye light trapping: texture period Λ below the wavelength λ -->
      <g v-else-if="kind === 'waves'">
        <path v-for="x in [40, 140]" :key="`wf${x}`" class="dg-ray" :d="`M40 ${x === 40 ? 12 : 38}H140`" />
        <path class="dg-ray" :d="arrow(90, 4, 90, 58)" />
        <path class="dg-leader" d="M146 12H150V38H146" />
        <text class="dg-label dg-label-italic" x="154" y="25" dy="0.35em">λ</text>
        <path v-for="x in cones" :key="x" class="dg-layer mat-texture" :d="`M${x} 96Q${x + 8} 36 ${x + 16} 96Z`" />
        <rect class="dg-layer mat-pvk" x="16" y="96" width="224" height="28" />
        <rect class="dg-layer mat-glass" x="16" y="124" width="224" height="13" />
        <text class="dg-on-dark" x="22" y="113">perovskite absorber</text>
        <text class="dg-label dg-small" x="22" y="131" dy="0.35em">glass</text>
        <path class="dg-ray" :d="arrow(130, 100, 130, 120, 3.5)" />
        <path class="dg-leader" d="M184 62V58H200V62" />
        <text class="dg-label dg-small" x="192" y="52" text-anchor="middle">Λ &lt; λ</text>
        <path class="dg-ray dg-ray-weak" :d="arrow(226, 62, 226, 24, 3.5)" />
        <text class="dg-label dg-small" x="232" y="24" dy="0.35em">weak reflection</text>
        <path class="dg-leader dg-guide" d="M241 66H258M241 96H258" />
        <rect v-for="(step, index) in indexSteps" :key="`n${index}`" class="dg-index" x="260" :y="66 + index * 6" width="12" height="6" :style="{ fillOpacity: step }" />
        <rect class="dg-index-frame" x="260" y="66" width="12" height="30" />
        <text class="dg-label dg-small" x="276" y="67" dy="0.35em">n ≈ 1</text>
        <text class="dg-label dg-small" x="276" y="95" dy="0.35em">n film</text>
        <text class="dg-label dg-small" x="266" y="110" text-anchor="middle">graded n</text>
        <text class="dg-label dg-small" x="266" y="120" text-anchor="middle">(effective)</text>
      </g>

      <!-- 6. Coupled optical–electrical–thermal simulation -->
      <g v-else-if="kind === 'pipeline'">
        <path class="dg-leader" d="M12 34V28H308V34" />
        <text class="dg-label" x="160" y="20" text-anchor="middle">Python automation · shared device state</text>
        <rect class="dg-box mat-optical" x="12" y="44" width="84" height="48" rx="5" />
        <rect class="dg-box mat-electrical" x="118" y="44" width="84" height="48" rx="5" />
        <rect class="dg-box mat-thermal" x="224" y="44" width="84" height="48" rx="5" />
        <text class="dg-box-title" x="54" y="63" text-anchor="middle">Optical</text>
        <text class="dg-label dg-small" x="54" y="78" text-anchor="middle">Lumerical FDTD</text>
        <text class="dg-box-title" x="160" y="63" text-anchor="middle">Electrical</text>
        <text class="dg-label dg-small" x="160" y="78" text-anchor="middle">Lumerical CHARGE</text>
        <text class="dg-box-title" x="266" y="63" text-anchor="middle">Thermal</text>
        <text class="dg-label dg-small" x="266" y="78" text-anchor="middle">Lumerical HEAT</text>
        <path class="dg-flow" :d="arrow(96, 68, 116, 68)" />
        <text class="dg-label dg-small" x="107" y="62" text-anchor="middle">G(r)</text>
        <path class="dg-flow" :d="arrow(202, 68, 222, 68)" />
        <text class="dg-label dg-small" x="213" y="62" text-anchor="middle">Q(r)</text>
        <path class="dg-flow dg-flow-back" :d="`M266 92V118H54V94` + head(54, 118, 54, 94)" />
        <text class="dg-label dg-small" x="160" y="113" text-anchor="middle">T(r) → n, k, mobility (feedback)</text>
        <text class="dg-label dg-small" x="160" y="140" text-anchor="middle">outputs: J–V, EQE, temperature map</text>
      </g>
    </svg>
    <figcaption v-if="caption" class="research-caption">{{ caption }}</figcaption>
  </figure>
</template>
