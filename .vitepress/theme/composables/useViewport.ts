import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const MOBILE_BREAKPOINT = 768

const viewportWidth = ref<number>(typeof window === 'undefined' ? MOBILE_BREAKPOINT + 1 : window.innerWidth)
const hasMounted = ref(false)

let subscriberCount = 0
let resizeHandler: (() => void) | null = null

function updateViewportWidth() {
  if (typeof window === 'undefined') return
  viewportWidth.value = window.innerWidth
}

function ensureViewportListener() {
  if (hasMounted.value || typeof window === 'undefined') return

  resizeHandler = () => updateViewportWidth()
  window.addEventListener('resize', resizeHandler, { passive: true })
  updateViewportWidth()
  hasMounted.value = true
}

function cleanupViewportListener() {
  if (!hasMounted.value || resizeHandler === null || typeof window === 'undefined') return
  window.removeEventListener('resize', resizeHandler)
  resizeHandler = null
  hasMounted.value = false
}

export function useViewport() {
  onMounted(() => {
    subscriberCount += 1
    ensureViewportListener()
  })

  onBeforeUnmount(() => {
    subscriberCount = Math.max(0, subscriberCount - 1)
    if (subscriberCount === 0) cleanupViewportListener()
  })

  return {
    viewportWidth,
    isMobile: computed(() => viewportWidth.value <= MOBILE_BREAKPOINT),
    layoutMode: computed(() => viewportWidth.value <= MOBILE_BREAKPOINT ? 'mobile' : 'desktop'),
  }
}
