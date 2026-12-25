// Citation formatters for the "Cite" dialog: APA 7, IEEE and BibTeX.
// Author lists may end in "et al." when the CV does not name every co-author;
// the formatters keep that truthfully instead of inventing names.
import { buildBibtex, canExportBibtex } from './bibtex.mjs'

export const CITATION_STYLES = [
  { id: 'apa', label: 'APA 7' },
  { id: 'ieee', label: 'IEEE' },
  { id: 'bibtex', label: 'BibTeX' },
]

const ET_AL = /^et\s+al\.?$/i

function clean(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function stripTrailingPeriod(value) {
  return clean(value).replace(/[.\s]+$/, '')
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
}

/** Split "Minhaz Mahmood", "Islam M.T." or "Mahmood, M." into family name and initials. */
export function parseAuthorName(author) {
  const value = clean(author)
  if (!value || ET_AL.test(value)) return null

  let family
  let given
  if (value.includes(',')) {
    const [left, ...rest] = value.split(',')
    family = left.trim()
    given = rest.join(' ').trim()
  } else {
    const tokens = value.split(' ')
    const initialTokens = tokens.filter((token) => token.includes('.'))
    if (initialTokens.length && initialTokens.length < tokens.length) {
      family = tokens.filter((token) => !token.includes('.')).join(' ')
      given = initialTokens.join(' ')
    } else {
      family = tokens.at(-1)
      given = tokens.slice(0, -1).join(' ')
    }
  }
  const initials = given
    .split(/[\s.\-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase())
  return { family, initials }
}

function authorList(publication) {
  const raw = (publication?.authors ?? []).map(clean).filter(Boolean)
  const hasEtAl = raw.some((author) => ET_AL.test(author))
  const names = raw.map(parseAuthorName).filter(Boolean)
  return { names, hasEtAl }
}

function link(publication) {
  if (publication.doi) return `https://doi.org/${publication.doi}`
  return publication.doiUrl || publication.publisherUrl || ''
}

function apaAuthors({ names, hasEtAl }) {
  const formatted = names.map(({ family, initials }) => (initials.length ? `${family}, ${initials.map((initial) => `${initial}.`).join(' ')}` : family))
  if (hasEtAl) return `${formatted.join(', ')}, et al.`
  if (formatted.length === 1) return formatted[0]
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`
  return `${formatted.slice(0, -1).join(', ')}, & ${formatted.at(-1)}`
}

function ieeeAuthors({ names, hasEtAl }) {
  const formatted = names.map(({ family, initials }) => [...initials.map((initial) => `${initial}.`), family].join(' '))
  // IEEE lists up to six authors; beyond that (or when the list is incomplete) "et al." follows the first.
  if (hasEtAl || formatted.length > 6) return `${formatted[0]} et al.`
  if (formatted.length === 1) return formatted[0]
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`
  return `${formatted.slice(0, -1).join(', ')}, and ${formatted.at(-1)}`
}

export function canCite(publication) {
  return canExportBibtex(publication)
}

/**
 * Format one publication. `html: true` escapes the text and italicises the venue
 * for on-page display; the default plain text is what goes to the clipboard.
 */
export function formatCitation(publication, style = 'apa', { html = false } = {}) {
  if (!canCite(publication)) throw new Error('Citation export requires at least one verified author name')
  if (style === 'bibtex') {
    const entry = buildBibtex(publication)
    return html ? escapeHtml(entry) : entry
  }

  const authors = authorList(publication)
  const title = stripTrailingPeriod(publication.title)
  const venueText = stripTrailingPeriod(publication.venue)
  const year = publication.year ? String(publication.year) : 'n.d.'
  const url = link(publication)
  const text = (value) => (html ? escapeHtml(value) : value)
  const venue = html ? `<em>${escapeHtml(venueText)}</em>` : venueText

  if (style === 'apa') {
    return `${text(apaAuthors(authors))} (${year}). ${text(title)}${publication.category === 'preprint' ? ' [Preprint]' : ''}. ${venue}.${url ? ` ${text(url)}` : ''}`
  }
  if (style === 'ieee') {
    const tail = publication.doi ? `, doi: ${text(publication.doi)}.` : url ? `. [Online]. Available: ${text(url)}` : '.'
    return `${text(ieeeAuthors(authors))}, “${text(title)},” ${venue}, ${year}${tail}`
  }
  throw new Error(`Unknown citation style: ${style}`)
}
