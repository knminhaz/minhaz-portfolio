// Derived publication metrics. Every figure comes from the site's own records;
// anything that cannot be established from them is reported as unknown.
import { normalizeTitle } from './parse-cv-tex.mjs'

const ET_AL = /^et\s+al\.?$/i
const QUARTILES = new Set(['Q1', 'Q2', 'Q3', 'Q4'])

/** first | middle | last | unknown. "last" and "middle" need a complete author list. */
export function authorPosition(authors, isSelf) {
  const list = (authors ?? []).map((author) => String(author).trim()).filter(Boolean)
  const complete = !list.some((author) => ET_AL.test(author))
  const index = list.findIndex((author) => !ET_AL.test(author) && isSelf(author))
  if (index === 0) return 'first'
  if (index < 0 || !complete) return 'unknown'
  return index === list.length - 1 ? 'last' : 'middle'
}

export function authorshipSummary(items, totalCitations) {
  const positions = { first: 0, middle: 0, last: 0, unknown: 0 }
  let firstAuthorCitations = 0
  for (const item of items) {
    positions[item.authorPosition ?? 'unknown'] += 1
    if (item.authorRole === 'first') firstAuthorCitations += item.citations ?? 0
  }
  const share = totalCitations > 0 && firstAuthorCitations <= totalCitations
    ? Math.round((firstAuthorCitations / totalCitations) * 100)
    : null
  return { positions, firstAuthorCitations, firstAuthorCitationShare: share }
}

/**
 * Latest yearly comparison. The sync year is still running, so it is used only when it
 * already exceeds the previous year; otherwise the last two complete years are compared.
 */
export function citationGrowth(series, syncedAt) {
  const syncYear = new Date(syncedAt ?? NaN).getUTCFullYear()
  if (!Array.isArray(series) || Number.isNaN(syncYear)) return null
  const byYear = new Map(series.map((point) => [point.year, point.citations]))
  for (const year of [syncYear, syncYear - 1]) {
    const current = byYear.get(year)
    const previous = byYear.get(year - 1)
    if (current === undefined || !previous || current <= previous) continue
    return { year, citations: current, previous, percent: Math.round(((current - previous) / previous) * 100), partial: year === syncYear }
  }
  return null
}

/** Venue lookup from data/journal-rankings.json; empty until the owner sets "approved": true. */
export function buildRankingLookup(raw) {
  const lookup = new Map()
  if (raw?.approved !== true) return lookup
  for (const journal of raw.journals ?? []) {
    if (!QUARTILES.has(journal?.quartile)) continue
    lookup.set(normalizeTitle(journal.venue), { quartile: journal.quartile, source: raw.source, year: raw.year })
  }
  return lookup
}

function latestImpactFactor(journal) {
  return Object.entries(journal?.impactFactor ?? {})
    .map(([year, value]) => ({ year: Number(year), value }))
    .filter((entry) => Number.isInteger(entry.year) && typeof entry.value === 'number' && entry.value > 0)
    .sort((left, right) => right.year - left.year)[0] ?? null
}

/** Latest JCR impact factor per venue; approved separately from the SCImago quartiles. */
export function buildImpactLookup(raw) {
  const lookup = new Map()
  if (raw?.jcr?.approved !== true) return lookup
  for (const journal of raw.jcr.journals ?? []) {
    const latest = latestImpactFactor(journal)
    if (!latest) continue
    lookup.set(normalizeTitle(journal.venue), { ...latest, quartile: QUARTILES.has(journal.quartile) ? journal.quartile : '', source: raw.jcr.source })
  }
  return lookup
}

export function validateRankings(raw, venues = []) {
  const issues = { errors: [], warnings: [] }
  if (raw === null || raw === undefined) return issues
  if (typeof raw !== 'object' || !Array.isArray(raw.journals)) {
    issues.errors.push('data/journal-rankings.json must be an object with a "journals" array')
    return issues
  }
  if (raw.approved === true && (!raw.source || !Number.isInteger(raw.year))) {
    issues.errors.push('data/journal-rankings.json needs "source" and an integer "year" before it can be approved')
  }
  const known = new Set(venues.map(normalizeTitle))
  ;(raw.jcr?.journals ?? []).forEach((journal, index) => {
    const where = `data/journal-rankings.json jcr.journals[${index}]`
    if (!journal?.venue) issues.errors.push(`${where}.venue is required`)
    else if (venues.length && !known.has(normalizeTitle(journal.venue))) issues.warnings.push(`${where}: no publication in "${journal.venue}"`)
    if (journal?.quartile && !QUARTILES.has(journal.quartile)) issues.errors.push(`${where}.quartile must be Q1, Q2, Q3 or Q4`)
    if (!latestImpactFactor(journal)) issues.errors.push(`${where}.impactFactor needs at least one { "year": number } value`)
  })
  raw.journals.forEach((journal, index) => {
    const where = `data/journal-rankings.json journals[${index}]`
    if (!journal?.venue) issues.errors.push(`${where}.venue is required`)
    else if (venues.length && !known.has(normalizeTitle(journal.venue))) issues.warnings.push(`${where}: no publication in "${journal.venue}"`)
    if (journal?.quartile && !QUARTILES.has(journal.quartile)) issues.errors.push(`${where}.quartile must be Q1, Q2, Q3 or Q4`)
  })
  return issues
}
