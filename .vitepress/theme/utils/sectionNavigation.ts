export const SECTION_IDS = ['home', 'research', 'publications', 'cv'] as const

export type SectionId = typeof SECTION_IDS[number]

const SECTION_TO_PATH: Record<SectionId, string> = {
  home: '/',
  research: '/research',
  publications: '/publications',
  cv: '/cv',
}

export function pathForSection(sectionId: SectionId) {
  return SECTION_TO_PATH[sectionId]
}

export function sectionForPath(pathname: string): SectionId {
  const normalized = pathname
    .replace(/index\.html$/i, '')
    .replace(/\.html$/i, '')
    .replace(/\/+$/, '') || '/'

  const matchedEntry = Object.entries(SECTION_TO_PATH).find(([, path]) => path === normalized)
  return (matchedEntry?.[0] as SectionId | undefined) ?? 'home'
}

export function scrollToSection(sectionId: SectionId, behavior: ScrollBehavior = 'smooth') {
  const container = document.getElementById('scroll-root')
  const target = document.getElementById(sectionId)

  if (!container || !target) return

  container.scrollTo({
    top: target.offsetTop,
    behavior,
  })
}

export function syncUrlToSection(sectionId: SectionId) {
  const nextPath = pathForSection(sectionId)
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'

  if (currentPath === nextPath) return

  window.history.replaceState({}, '', nextPath)
}
