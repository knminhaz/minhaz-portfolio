export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** In-page events the quick search uses to open a paper or research theme that may be filtered out or collapsed. */
export const SHOW_PUBLICATION_EVENT = 'portfolio:show-publication'
export const SHOW_RESEARCH_EVENT = 'portfolio:show-research'

/** Scroll an element into view below the sticky header, then flash a highlight ring on it. */
export function focusAndHighlight(element: HTMLElement | null) {
  if (!element) return
  element.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' })
  element.classList.remove('is-highlighted')
  void element.offsetWidth
  element.classList.add('is-highlighted')
  window.setTimeout(() => element.classList.remove('is-highlighted'), 2200)
  const focusTarget = element.querySelector<HTMLElement>('[data-focus-target]') ?? element
  focusTarget.focus({ preventScroll: true })
}
