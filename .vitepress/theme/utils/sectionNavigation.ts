export const SECTION_IDS = ['home', 'research', 'publications', 'cv'] as const

export type SectionId = typeof SECTION_IDS[number]

const SECTION_TO_PATH: Record<SectionId, string> = {
  home: '/',
  research: '/research',
  publications: '/publications',
  cv: '/cv',
}

function siteBase() {
  // VitePress exposes the configured base at runtime through import.meta.env.BASE_URL.
  return (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
}

export function pathForSection(sectionId: SectionId) {
  const path = SECTION_TO_PATH[sectionId]
  return `${siteBase()}${path === '/' ? '/' : path}`
}

export function sectionForPath(pathname: string): SectionId {
  const base = siteBase()
  const withoutBase = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname
  const normalized = withoutBase
    .replace(/index\.html$/i, '')
    .replace(/\.html$/i, '')
    .replace(/\/+$/, '') || '/'

  const matchedEntry = Object.entries(SECTION_TO_PATH).find(([, path]) => path === normalized)
  return (matchedEntry?.[0] as SectionId | undefined) ?? 'home'
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function scrollToSection(sectionId: SectionId, behavior: ScrollBehavior = 'smooth') {
  const target = document.getElementById(sectionId)
  if (!target) return

  if (sectionId === 'home') {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : behavior })
  } else {
    // scroll-margin-top in CSS keeps headings clear of the sticky header.
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : behavior, block: 'start' })
  }
  syncUrlToSection(sectionId)
  const heading = target.querySelector('h1, h2') as HTMLElement | null
  heading?.focus({ preventScroll: true })
}

export function syncUrlToSection(sectionId: SectionId) {
  const normalize = (value: string) => value.replace(/\/+$/, '') || '/'
  const nextPath = pathForSection(sectionId)
  if (normalize(window.location.pathname) === normalize(nextPath)) return
  window.history.replaceState(window.history.state, '', nextPath + window.location.search)
}
