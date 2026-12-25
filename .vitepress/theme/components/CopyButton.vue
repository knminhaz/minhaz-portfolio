<script setup lang="ts">
import { ref } from 'vue'
import { copyText } from '../utils/clipboard'

const props = defineProps<{ text: string; label: string; copiedLabel?: string }>()
const state = ref<'idle' | 'copied' | 'failed'>('idle')
let timer = 0

async function copy() {
  state.value = (await copyText(props.text)) ? 'copied' : 'failed'
  window.clearTimeout(timer)
  timer = window.setTimeout(() => { state.value = 'idle' }, 2400)
}
</script>

<template>
  <button type="button" class="copy-button" :class="state" :title="label" @click="copy">
    <svg v-if="state === 'copied'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" /></svg>
    <span class="visually-hidden">{{ label }}</span>
    <span class="copy-feedback" role="status" aria-live="polite">{{ state === 'copied' ? (copiedLabel ?? 'Copied') : state === 'failed' ? `Copy blocked: ${text}` : '' }}</span>
  </button>
</template>
