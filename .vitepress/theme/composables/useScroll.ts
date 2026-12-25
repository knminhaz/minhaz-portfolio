import { onBeforeUnmount, onMounted, ref } from 'vue'

// One shared, rAF-throttled scroll listener for the header state, progress bar and back-to-top button.
const scrollY = ref(0)
const progress = ref(0)
let subscribers = 0
let frame = 0

function measure() {
  frame = 0
  scrollY.value = window.scrollY
  const max = document.documentElement.scrollHeight - window.innerHeight
  progress.value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
}

function onScroll() {
  if (!frame) frame = window.requestAnimationFrame(measure)
}

export function useScroll() {
  onMounted(() => {
    if (subscribers++ === 0) {
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onScroll, { passive: true })
    }
    measure()
  })
  onBeforeUnmount(() => {
    if (--subscribers === 0) {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
    }
  })
  return { scrollY, progress }
}
