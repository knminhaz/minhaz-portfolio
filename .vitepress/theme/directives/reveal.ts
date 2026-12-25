import type { Directive } from 'vue'
import { prefersReducedMotion } from '../utils/motion'

let observer: IntersectionObserver | null = null

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.remove('reveal-pending')
        observer?.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  )
  return observer
}

/**
 * v-reveal: fade content in as it scrolls into view. Content is visible by default
 * (server render, no JS, reduced motion, already on screen); only blocks below the
 * fold are hidden, and only once JavaScript knows it can reveal them again.
 */
export const reveal: Directive<HTMLElement> = {
  mounted(element) {
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return
    if (element.getBoundingClientRect().top < window.innerHeight) return
    element.classList.add('reveal', 'reveal-pending')
    getObserver().observe(element)
  },
  beforeUnmount(element) {
    observer?.unobserve(element)
  },
  getSSRProps() {
    return {}
  },
}
