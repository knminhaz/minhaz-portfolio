import { ref } from 'vue'

export function useCounter(target: number, duration = 1800) {
  const count = ref(0)
  let started = false

  function start() {
    if (started) return
    started = true
    const startTime = performance.now()
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const ease = 1 - Math.pow(1 - progress, 3)
      count.value = Math.round(target * ease)
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  return { count, start }
}
