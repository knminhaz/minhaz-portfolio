<script setup lang="ts">
type Position = 'first' | 'middle' | 'last'
const props = defineProps<{ positions: Record<Position | 'unknown', number> }>()

const LABELS: Record<Position, string> = { first: 'First author', middle: 'Middle author', last: 'Last author' }
const segments = (['first', 'middle', 'last'] as Position[])
  .map((id) => ({ id, label: LABELS[id], count: props.positions[id] }))
  .filter((segment) => segment.count > 0)
</script>

<template>
  <!-- Hidden while any author list is incomplete: the split would be a guess. -->
  <div v-if="segments.length && !positions.unknown" class="authorship">
    <p class="label">Position in author list</p>
    <div class="authorship-bar" aria-hidden="true">
      <span v-for="segment in segments" :key="segment.id" :class="segment.id" :style="{ flexGrow: segment.count }" />
    </div>
    <ul class="authorship-key">
      <li v-for="segment in segments" :key="segment.id" :class="segment.id"><i aria-hidden="true" />{{ segment.label }}: {{ segment.count }}</li>
    </ul>
  </div>
</template>
