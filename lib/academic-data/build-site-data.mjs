import fs from 'node:fs'
import path from 'node:path'
import { cleanLatex, getEmptyCvData, normalizeTitle, parseCvTex, slugify } from './parse-cv-tex.mjs'

const DEFAULT_ROOT_DIR = process.cwd()
const TITLE_STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'by',
  'for',
  'from',
  'in',
  'into',
  'of',
  'on',
  'or',
  'the',
  'to',
  'under',
  'with',
])

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8')
}

function readJsonIfExists(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback
  return JSON.parse(readText(filePath))
}

function computeHIndex(citations) {
  const sorted = [...citations].sort((left, right) => right - left)
  let hIndex = 0

  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index] >= index + 1) hIndex = index + 1
  }

  return hIndex
}

function coerceYear(value) {
  const year = Number(value)
  return Number.isFinite(year) ? year : null
}

function buildTitleVariants(title) {
  const cleaned = cleanLatex(title)
  const variants = new Set()
  const fullKey = normalizeTitle(cleaned)
  if (fullKey) variants.add(fullKey)

  const colonPrefix = cleaned.split(':')[0]?.trim()
  const dashPrefix = cleaned.split(/\s[-\u2013\u2014]\s/)[0]?.trim()

  if (colonPrefix) variants.add(normalizeTitle(colonPrefix))
  if (dashPrefix) variants.add(normalizeTitle(dashPrefix))

  return [...variants].filter(Boolean)
}

function tokenizeTitle(title) {
  return cleanLatex(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !TITLE_STOP_WORDS.has(token))
}

function computeTokenOverlap(leftTitle, rightTitle) {
  const leftTokens = new Set(tokenizeTitle(leftTitle))
  const rightTokens = new Set(tokenizeTitle(rightTitle))

  if (!leftTokens.size || !rightTokens.size) return 0

  let intersection = 0
  for (const token of leftTokens) {
    if (rightTokens.has(token)) intersection += 1
  }

  return intersection / Math.max(leftTokens.size, rightTokens.size)
}

function buildScholarIndex(scholarData, cvPublications = []) {
  const papers = Array.isArray(scholarData?.papers) ? scholarData.papers : []
  const exactMap = new Map()
  const variantMap = new Map()
  const unmatchedScholarTitles = []
  const matchedScholarKeys = new Set()
  const cvRecords = cvPublications.map((publication) => ({
    key: publication.key || normalizeTitle(publication.title),
    title: publication.title,
    year: coerceYear(publication.year),
  }))

  const normalizedPapers = papers
    .filter((paper) => paper?.title)
    .map((paper) => ({
      title: cleanLatex(paper.title),
      citations: Number(paper.citations ?? 0),
      year: coerceYear(paper.year),
      scholarUrl: paper.scholarUrl ?? '',
    }))

  for (const paper of normalizedPapers) {
    const record = {
      title: paper.title,
      citations: paper.citations,
      year: paper.year,
      scholarUrl: paper.scholarUrl,
      matchType: 'unmatched',
      matchedKey: '',
    }
    const exactKey = normalizeTitle(paper.title)

    if (exactKey) exactMap.set(exactKey, record)
  }

  for (const paper of normalizedPapers) {
    const paperKeys = buildTitleVariants(paper.title)
    let matchedKey = ''
    let matchType = ''

    for (const variant of paperKeys) {
      const exactMatch = cvRecords.find((publication) => publication.key === variant)
      if (exactMatch) {
        matchedKey = exactMatch.key
        matchType = variant === normalizeTitle(paper.title) ? 'exact' : 'prefix'
        break
      }
    }

    if (!matchedKey) {
      let bestCandidate = null
      let secondBestScore = 0

      for (const publication of cvRecords) {
        const overlap = computeTokenOverlap(paper.title, publication.title)
        const sameYear = !paper.year || !publication.year || paper.year === publication.year
        const score = overlap + (sameYear ? 0.05 : 0)

        if (!bestCandidate || score > bestCandidate.score) {
          secondBestScore = bestCandidate?.score ?? 0
          bestCandidate = { key: publication.key, title: publication.title, score }
        } else if (score > secondBestScore) {
          secondBestScore = score
        }
      }

      if (bestCandidate && bestCandidate.score >= 0.78 && bestCandidate.score - secondBestScore >= 0.08) {
        matchedKey = bestCandidate.key
        matchType = 'token_overlap'
      }
    }

    const exactKey = normalizeTitle(paper.title)
    const scholarRecord = exactMap.get(exactKey) ?? {
      title: paper.title,
      citations: paper.citations,
      year: paper.year,
      scholarUrl: paper.scholarUrl,
      matchType: 'unmatched',
      matchedKey: '',
    }

    if (matchedKey) {
      scholarRecord.matchType = matchType
      scholarRecord.matchedKey = matchedKey
      variantMap.set(matchedKey, scholarRecord)
      matchedScholarKeys.add(exactKey)
    } else {
      unmatchedScholarTitles.push(paper.title)
    }
  }

  return {
    exactMap,
    variantMap,
    diagnostics: {
      totalScholarPapers: normalizedPapers.length,
      matchedScholarPapers: matchedScholarKeys.size,
      unmatchedScholarTitles,
    },
  }
}

function deriveCategory(venue) {
  const normalizedVenue = venue.toLowerCase()
  if (normalizedVenue.includes('research square') || normalizedVenue.includes('preprint')) return 'preprint'
  return 'journal'
}

function buildScholarDiagnostics(cvData, scholarData, scholarIndex, items) {
  const unmatchedCvPublications = items
    .filter((item) => !item.scholarMatch.matched)
    .map((item) => item.title)
  const totalScholarPapers = scholarIndex.diagnostics.totalScholarPapers
  const matchedScholarPapers = scholarIndex.diagnostics.matchedScholarPapers

  return {
    source: scholarData?.source ?? 'local_seed',
    syncStatus: scholarData?.syncStatus ?? 'local_seed',
    fetchMethod: scholarData?.fetchMethod ?? 'unknown',
    lastAttemptedAt: scholarData?.lastAttemptedAt ?? null,
    lastSyncedAt: scholarData?.lastSyncedAt ?? null,
    totalScholarPapers,
    matchedScholarPapers,
    unmatchedScholarTitles: scholarIndex.diagnostics.unmatchedScholarTitles,
    unmatchedCvPublications,
    coverageRatio: totalScholarPapers > 0 ? matchedScholarPapers / totalScholarPapers : 0,
    profileUrl: scholarData?.profileUrl ?? '',
    authorName: scholarData?.scholarProfile?.name ?? cvData.header.name,
    warnings: Array.isArray(scholarData?.warnings) ? scholarData.warnings : [],
    warning: scholarData?.warning ?? '',
  }
}

function buildPublicationMetrics(items, scholarData, scholarDiagnostics) {
  const citationSeries = items.map((item) => item.citations)

  return {
    total: items.length,
    journalCount: items.filter((item) => item.category === 'journal').length,
    preprintCount: items.filter((item) => item.category === 'preprint').length,
    totalCitations: Number(scholarData?.totalCitations ?? citationSeries.reduce((sum, count) => sum + count, 0)),
    hIndex: Number(scholarData?.hIndex ?? computeHIndex(citationSeries)),
    i10Index: Number(scholarData?.i10Index ?? items.filter((item) => item.citations >= 10).length),
    lastSyncedAt: scholarData?.lastSyncedAt ?? null,
    syncStatus: scholarData?.syncStatus ?? 'local_seed',
    scholarSource: scholarData?.source ?? 'local_seed',
    scholarProfileUrl: scholarData?.profileUrl ?? '',
    matchedScholarPapers: scholarDiagnostics.matchedScholarPapers,
    totalScholarPapers: scholarDiagnostics.totalScholarPapers,
    scholarCoverageRatio: scholarDiagnostics.coverageRatio,
  }
}

function buildPublications(cvData, overrides, scholarData) {
  const overrideMap = new Map(
    overrides
      .filter((entry) => entry?.title)
      .map((entry) => [normalizeTitle(entry.title), entry])
  )
  const scholarIndex = buildScholarIndex(scholarData, cvData.publications)
  const scholarMap = scholarIndex.variantMap

  const items = cvData.publications.map((publication) => {
    const key = publication.key || normalizeTitle(publication.title)
    const override = overrideMap.get(key) ?? {}
    const scholarRecord = scholarMap.get(key) ?? scholarIndex.exactMap.get(key) ?? {}
    const doi = override.doi ?? ''
    const authors = Array.isArray(override.authors) && override.authors.length
      ? override.authors.map((author) => cleanLatex(author))
      : [cvData.header.name]

    return {
      slug: override.slug ?? publication.slug ?? slugify(publication.title),
      key,
      title: override.title ?? publication.title,
      shortTitle: (override.shortTitle ?? publication.title).split(':')[0],
      authors,
      authorsLabel: authors.join(', '),
      venue: override.venue ?? publication.venue,
      year: Number(override.year ?? publication.year),
      category: override.category ?? deriveCategory(override.venue ?? publication.venue),
      doi,
      doiUrl: doi ? `https://doi.org/${doi}` : '',
      publisherUrl: override.publisherUrl ?? publication.publisherUrl ?? '',
      scholarUrl: scholarRecord.scholarUrl ?? override.scholarUrl ?? '',
      citations: Number(scholarRecord.citations ?? override.citations ?? 0),
      topics: Array.isArray(override.topics) ? override.topics.map((topic) => cleanLatex(topic)) : [],
      summary: override.summary ? cleanLatex(override.summary) : '',
      featured: Boolean(override.featured),
      sourceTitle: publication.title,
      abstract: override.abstract ? cleanLatex(override.abstract) : '',
      scholarMatch: {
        matched: Boolean(scholarRecord.matchedKey),
        matchType: scholarRecord.matchType ?? 'none',
        scholarTitle: scholarRecord.title ?? '',
      },
    }
  })

  items.sort((left, right) => right.year - left.year || right.citations - left.citations)

  const scholarDiagnostics = buildScholarDiagnostics(cvData, scholarData, scholarIndex, items)
  const metrics = buildPublicationMetrics(items, scholarData, scholarDiagnostics)
  const featured = items.filter((item) => item.featured).sort((left, right) => right.citations - left.citations)

  return {
    generatedAt: new Date().toISOString(),
    source: {
      cv: 'assets/CV_2026.tex',
      scholar: scholarData?.source ?? 'local_seed',
      overrides: 'data/publication-overrides.json',
    },
    summary: metrics,
    scholarDiagnostics,
    featured,
    latest: items[0] ?? null,
    mostCited: [...items].sort((left, right) => right.citations - left.citations)[0] ?? null,
    items,
  }
}

function validatePublications(cvData, overrides, publications) {
  const issues = { errors: [], warnings: [] }
  const seenCvTitles = new Set()
  const seenOverrideTitles = new Set()
  const publicationKeys = new Set(publications.items.map((item) => item.key))

  for (const publication of cvData.publications) {
    if (seenCvTitles.has(publication.key)) {
      issues.errors.push(`Duplicate publication title in assets/CV_2026.tex: "${publication.title}"`)
    }
    seenCvTitles.add(publication.key)
  }

  for (const entry of overrides) {
    if (!entry.title) {
      issues.errors.push('publication-overrides.json contains an entry without a title')
      continue
    }

    const key = normalizeTitle(entry.title)
    if (seenOverrideTitles.has(key)) {
      issues.errors.push(`Duplicate publication override title: "${entry.title}"`)
    }
    seenOverrideTitles.add(key)

    if (!publicationKeys.has(key)) {
      issues.warnings.push(`Override did not match a publication in assets/CV_2026.tex: "${entry.title}"`)
    }
  }

  for (const item of publications.items) {
    if (!item.publisherUrl) {
      issues.errors.push(`Missing publisher URL for publication: "${item.title}"`)
    }

    if (!item.venue) {
      issues.errors.push(`Missing venue for publication: "${item.title}"`)
    }

    if (!item.doi) {
      issues.warnings.push(`Missing DOI for publication: "${item.title}"`)
    }

    if (!item.authors.length) {
      issues.errors.push(`Missing author list for publication: "${item.title}"`)
    }
  }

  const diagnostics = publications.scholarDiagnostics
  if (diagnostics.syncStatus === 'fallback') {
    issues.warnings.push(`Scholar sync is using cache fallback: ${diagnostics.warning || 'live refresh failed'}`)
  }

  if (diagnostics.syncStatus === 'seed') {
    issues.warnings.push('Scholar metrics are still using the seeded local snapshot')
  }

  if (diagnostics.syncStatus === 'cache') {
    issues.warnings.push('Scholar metrics were projected directly from cache without a fresh live or import sync')
  }

  if (diagnostics.totalScholarPapers > 0 && diagnostics.coverageRatio < 0.75) {
    issues.warnings.push(
      `Scholar title matching coverage is ${Math.round(diagnostics.coverageRatio * 100)}% (${diagnostics.matchedScholarPapers}/${diagnostics.totalScholarPapers})`
    )
  }

  for (const title of diagnostics.unmatchedCvPublications.slice(0, 5)) {
    issues.warnings.push(`No Scholar match found for CV publication: "${title}"`)
  }

  for (const title of diagnostics.unmatchedScholarTitles.slice(0, 5)) {
    issues.warnings.push(`Scholar paper not matched to assets/CV_2026.tex: "${title}"`)
  }

  return issues
}

export function resolvePortfolioPaths(rootDir = DEFAULT_ROOT_DIR) {
  return {
    rootDir,
    texPath: path.join(rootDir, 'assets', 'CV_2026.tex'),
    overridesPath: path.join(rootDir, 'data', 'publication-overrides.json'),
    scholarPath: path.join(rootDir, 'site.data', 'scholar.json'),
    scholarDiagnosticsOutPath: path.join(rootDir, 'site.data', 'scholar-diagnostics.json'),
    cvOutPath: path.join(rootDir, 'site.data', 'cv.json'),
    publicationsOutPath: path.join(rootDir, 'site.data', 'publications.json'),
  }
}

export function loadPortfolioData(options = {}) {
  const paths = resolvePortfolioPaths(options.rootDir)
  const tex = fs.existsSync(paths.texPath) ? readText(paths.texPath) : ''
  const cv = tex ? parseCvTex(tex) : getEmptyCvData()
  const overrides = readJsonIfExists(paths.overridesPath, [])
  const scholar = readJsonIfExists(paths.scholarPath, null)
  const publications = buildPublications(cv, overrides, scholar)
  const validation = validatePublications(cv, overrides, publications)

  return {
    cv,
    publications,
    scholar,
    validation,
  }
}

export function writePortfolioData(options = {}) {
  const paths = resolvePortfolioPaths(options.rootDir)
  const portfolioData = loadPortfolioData(options)

  fs.mkdirSync(path.dirname(paths.cvOutPath), { recursive: true })
  fs.writeFileSync(paths.cvOutPath, JSON.stringify(portfolioData.cv, null, 2))
  fs.writeFileSync(paths.publicationsOutPath, JSON.stringify(portfolioData.publications, null, 2))
  fs.writeFileSync(paths.scholarDiagnosticsOutPath, JSON.stringify(portfolioData.publications.scholarDiagnostics, null, 2))

  return {
    ...portfolioData,
    paths,
  }
}
