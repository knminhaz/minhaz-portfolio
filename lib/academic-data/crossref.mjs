// Turn a Crossref /works record into a publication-overrides.json entry and the
// matching \item line for the CV TeX source. Pure functions: no network, no I/O.
import { normalizeTitle } from './parse-cv-tex.mjs'
import { createSelfAuthorMatcher } from './profile.mjs'

export function normalizeDoi(value) {
  return String(value ?? '')
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .toLowerCase()
}

export function isDoi(value) {
  return /^10\.\d{4,9}\/\S+$/.test(normalizeDoi(value))
}

function stripMarkup(value) {
  return String(value ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function initials(given) {
  return String(given ?? '')
    .split(/[\s.-]+/)
    .filter(Boolean)
    .map((part) => `${part[0].toUpperCase()}.`)
    .join('')
}

/** "Islam M.T." style for co-authors, full profile name for the owner (matches existing overrides). */
export function formatAuthors(crossrefAuthors, selfName) {
  const isSelf = createSelfAuthorMatcher(selfName)
  return (crossrefAuthors ?? [])
    .map((author) => {
      if (author.name) return stripMarkup(author.name)
      const family = stripMarkup(author.family)
      const given = stripMarkup(author.given)
      if (!family) return given
      const full = `${given} ${family}`.trim()
      if (selfName && isSelf(full)) return selfName
      return given ? `${family} ${initials(given)}` : family
    })
    .filter(Boolean)
}

// Preprint servers whose Crossref records name only the publisher (e.g. "Wiley" for Authorea).
const PREPRINT_SERVERS = { '10.22541': 'Authorea', '10.21203': 'Research Square', '10.48550': 'arXiv', '10.26434': 'ChemRxiv' }

function issuedYear(message) {
  for (const field of ['published-print', 'published-online', 'issued', 'created']) {
    const year = message?.[field]?.['date-parts']?.[0]?.[0]
    if (Number.isInteger(year)) return year
  }
  return null
}

export function crossrefToOverride(message, { selfName = '', topics = [], summary = '' } = {}) {
  const title = stripMarkup(message?.title?.[0])
  if (!title) throw new Error('Crossref record has no title')
  const doi = normalizeDoi(message.DOI)
  const isPreprint = message.type === 'posted-content' || message.subtype === 'preprint'
  const server = isPreprint ? PREPRINT_SERVERS[doi.split('/')[0]] : ''
  const venue = server || stripMarkup(message['container-title']?.[0] || message.institution?.[0]?.name || message.publisher)
  const entry = {
    title,
    authors: formatAuthors(message.author, selfName),
    venue,
    year: issuedYear(message),
    doi: message.DOI ?? doi,
    publisherUrl: message.resource?.primary?.URL || message.URL || (doi ? `https://doi.org/${doi}` : ''),
    category: isPreprint ? 'preprint' : 'journal',
    topics,
  }
  if (summary) entry.summary = summary
  return entry
}

export function findDuplicate(entry, overrides, cvPublications = []) {
  const doi = normalizeDoi(entry.doi)
  const key = normalizeTitle(entry.title)
  const override = overrides.find((item) => (doi && normalizeDoi(item.doi) === doi) || normalizeTitle(item.title ?? '') === key)
  const inCv = cvPublications.some((item) => item.key === key)
  return { override: override ?? null, inCv }
}

const TEX_SPECIALS = { '&': '\\&', '%': '\\%', $: '\\$', '#': '\\#', _: '\\_', '{': '\\{', '}': '\\}' }

export function escapeTex(value) {
  return String(value ?? '').replace(/[&%$#_{}]/g, (character) => TEX_SPECIALS[character])
}

/** Line in the format parse-cv-tex.mjs reads: \item \href{url}{\textbf{Title}}. \textit{Venue}, 2026. */
export function texItemFor(entry) {
  return `    \\item \\href{${entry.publisherUrl}}{\\textbf{${escapeTex(entry.title)}}}. \\textit{${escapeTex(entry.venue)}}, ${entry.year}.`
}

/** Insert the item as the first entry of the Publications list (newest first). */
export function insertTexItem(tex, line) {
  const marker = /(\\noindent\s+\\textbf\{Publications\}\s*\\begin\{itemize\}(?:\[[^\]]*\])?\s*\n)/
  if (!marker.test(tex)) throw new Error('Could not find the "\\noindent \\textbf{Publications}" itemize block in the CV TeX')
  return tex.replace(marker, `$1${line}\n`)
}
