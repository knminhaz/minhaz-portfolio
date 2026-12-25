// Quick-search index (Ctrl/Cmd+K) over sections, research themes and publications.
// Pure functions so the ranking is unit-tested; the theme builds the index at load time.

export function foldText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

const KIND_ORDER = { section: 0, research: 1, publication: 2 }

/**
 * @param {{ sections?: {id: string, label: string, keywords?: string}[],
 *           research?: {id: string, title: string, question?: string, methods?: string[], status?: string}[],
 *           publications?: {slug: string, title: string, venue?: string, year?: number, authorsLabel?: string, topics?: string[]}[] }} sources
 */
export function buildSearchIndex({ sections = [], research = [], publications = [] } = {}) {
  return [
    ...sections.map((section) => ({
      id: `section:${section.id}`,
      kind: 'section',
      title: section.label,
      subtitle: 'Section',
      target: { type: 'section', id: section.id },
      haystack: foldText(`${section.label} ${section.keywords ?? ''}`),
    })),
    ...research.map((project) => ({
      id: `research:${project.id}`,
      kind: 'research',
      title: project.title,
      subtitle: project.status === 'ongoing' ? 'Research theme · ongoing' : 'Research theme',
      target: { type: 'research', id: project.id },
      haystack: foldText([project.title, project.question, (project.methods ?? []).join(' ')].join(' ')),
    })),
    ...publications.map((publication) => ({
      id: `publication:${publication.slug}`,
      kind: 'publication',
      title: publication.title,
      subtitle: [publication.venue, publication.year].filter(Boolean).join(', '),
      target: { type: 'publication', slug: publication.slug },
      haystack: foldText([publication.title, publication.venue, publication.year, publication.authorsLabel, (publication.topics ?? []).join(' ')].join(' ')),
    })),
  ]
}

/** Every query term must match; title hits rank above body hits; ties keep sections, then themes, then papers. */
export function searchIndex(index, query, { limit = 8 } = {}) {
  const terms = foldText(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return index.filter((entry) => entry.kind === 'section').slice(0, limit)

  return index
    .map((entry) => {
      if (!terms.every((term) => entry.haystack.includes(term))) return null
      const title = foldText(entry.title)
      let score = 0
      for (const term of terms) {
        if (title.startsWith(term)) score += 3
        else if (new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title)) score += 2
        else if (title.includes(term)) score += 1.5
        else score += 1
      }
      return { entry, score }
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || KIND_ORDER[left.entry.kind] - KIND_ORDER[right.entry.kind])
    .slice(0, limit)
    .map(({ entry }) => entry)
}
