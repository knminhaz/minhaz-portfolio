<script setup>
import { computed } from 'vue'
import katex from 'katex'

const props = defineProps({
  formula: { type: String, required: true },
  display: { type: Boolean, default: true },
})

const rendered = computed(() =>
  katex.renderToString(props.formula, {
    displayMode: props.display,
    throwOnError: false,
    strict: false,
  })
)
</script>

<template>
  <div v-html="rendered" class="math-block" />
</template>

<style scoped>
.math-block {
  font-size: 1.05rem;
  text-align: center;
  color: var(--text-1);
}
</style>
