import fs from 'node:fs'
import path from 'node:path'
import { cleanLatex, getEmptyCvData, normalizeTitle, parseCvTex, slugify } from './parse-cv-tex.mjs'
import { loadOptionalSections } from './sections.mjs'
import { authorPosition, authorshipSummary, buildImpactLookup, buildRankingLookup, citationGrowth, validateRankings } from './metrics.mjs'
import {
  createSelfAuthorMatcher,
  deriveAuthorRole,
  normalizeNews,
  normalizeProfile,
  validateNews,
  validateProfile,
} from './profile.mjs'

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
  try {
    return JSON.parse(readText(filePath))
  } catch (error) {
    throw new Error(`Invalid JSON in ${filePath}: ${error.message}`)
  }
}

function computeHIndex(citations) {
  const sorted = [...citations].sort((left, right) => right - left)
  let hIndex = 0

  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index] >= index + 1) hIndex = index + 1
  }

  return hIndex
}

export function coerceCitationCount(value) {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) return null
  const count = Number(value)
  return Number.isSafeInteger(count) && count >= 0 ? count : null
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
      citations: coerceCitationCount(paper.citations),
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

/**
 * Citations per year from Scholar ({year, citations}[] or a {year: count} map), oldest first.
 * Years Scholar omits between the first and last entry are real zeros, so they are filled in.
 * Returns [] when there is no usable data, which hides the chart.
 */
export function normalizeYearlyCitations(raw) {
  const pairs = Array.isArray(raw)
    ? raw.map((entry) => [entry?.year, entry?.citations ?? entry?.count])
    : raw && typeof raw === 'object' ? Object.entries(raw) : []
  const byYear = new Map()
  for (const [year, count] of pairs) {
    const numericYear = Number(year)
    const numericCount = coerceCitationCount(count)
    if (!Number.isInteger(numericYear) || numericYear < 1900 || numericCount === null) continue
    byYear.set(numericYear, numericCount)
  }
  if (!byYear.size) return []
  const years = [...byYear.keys()]
  const series = []
  for (let year = Math.min(...years); year <= Math.max(...years); year += 1) {
    series.push({ year, citations: byYear.get(year) ?? 0 })
  }
  return series
}

function buildPublicationMetrics(items, scholarData, scholarDiagnostics) {
  const citationSeries = items.map((item) => item.citations)
  const allPaperCountsKnown = citationSeries.every((count) => count !== null)
  const profileTotal = coerceCitationCount(scholarData?.totalCitations)
  const profileHIndex = coerceCitationCount(scholarData?.hIndex)
  const profileI10Index = coerceCitationCount(scholarData?.i10Index)

  return {
    total: items.length,
    firstAuthorCount: items.filter((item) => item.authorRole === 'first').length,
    journalCount: items.filter((item) => item.category === 'journal').length,
    preprintCount: items.filter((item) => item.category === 'preprint').length,
    totalCitations: profileTotal ?? (allPaperCountsKnown ? citationSeries.reduce((sum, count) => sum + count, 0) : null),
    hIndex: profileHIndex ?? (allPaperCountsKnown ? computeHIndex(citationSeries) : null),
    i10Index: profileI10Index ?? (allPaperCountsKnown ? items.filter((item) => item.citations >= 10).length : null),
    citationsPerYear: normalizeYearlyCitations(scholarData?.yearlyCitations),
    citationGrowth: citationGrowth(normalizeYearlyCitations(scholarData?.yearlyCitations), scholarData?.lastSyncedAt),
    ...authorshipSummary(items, profileTotal),
    lastSyncedAt: scholarData?.lastSyncedAt ?? null,
    syncStatus: scholarData?.syncStatus ?? 'local_seed',
    scholarSource: scholarData?.source ?? 'local_seed',
    scholarProfileUrl: scholarData?.profileUrl ?? '',
    matchedScholarPapers: scholarDiagnostics.matchedScholarPapers,
    totalScholarPapers: scholarDiagnostics.totalScholarPapers,
    scholarCoverageRatio: scholarDiagnostics.coverageRatio,
  }
}

export function buildPublications(cvData, overrides, scholarData, options = {}) {
  const isSelf = createSelfAuthorMatcher(options.selfName ?? cvData.header?.name ?? '')
  const overrideMap = new Map(
    overrides
      .filter((entry) => entry?.title)
      .map((entry) => [normalizeTitle(entry.title), entry])
  )
  const scholarIndex = buildScholarIndex(scholarData, cvData.publications)
  const scholarMap = scholarIndex.variantMap
  const rankings = buildRankingLookup(options.rankings)
  const impactFactors = buildImpactLookup(options.rankings)

  const items = cvData.publications.map((publication) => {
    const key = publication.key || normalizeTitle(publication.title)
    const override = overrideMap.get(key) ?? {}
    const scholarRecord = scholarMap.get(key) ?? scholarIndex.exactMap.get(key) ?? {}
    const doi = override.doi ?? ''
    const authors = Array.isArray(override.authors)
      ? override.authors.map((author) => cleanLatex(author)).filter(Boolean)
      : []

    const selfAuthors = authors.filter((author) => isSelf(author))
    const hasScholarRecord = Boolean(scholarRecord.title)
    const citationCount = hasScholarRecord
      ? coerceCitationCount(scholarRecord.citations)
      : coerceCitationCount(override.citations)

    return {
      slug: override.slug ?? publication.slug ?? slugify(publication.title),
      key,
      title: override.title ?? publication.title,
      shortTitle: (override.shortTitle ?? publication.title).split(':')[0],
      authors,
      authorsLabel: authors.join(', '),
      selfAuthors,
      authorRole: deriveAuthorRole(authors, isSelf),
      authorPosition: authorPosition(authors, isSelf),
      ranking: rankings.get(normalizeTitle(override.venue ?? publication.venue)) ?? null,
      impact: impactFactors.get(normalizeTitle(override.venue ?? publication.venue)) ?? null,
      venue: override.venue ?? publication.venue,
      year: Number(override.year ?? publication.year),
      category: override.category ?? deriveCategory(override.venue ?? publication.venue),
      doi,
      doiUrl: doi ? `https://doi.org/${doi}` : '',
      publisherUrl: override.publisherUrl ?? publication.publisherUrl ?? '',
      scholarUrl: scholarRecord.scholarUrl ?? override.scholarUrl ?? '',
      citations: citationCount,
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

  items.sort((left, right) => right.year - left.year || (right.citations ?? -1) - (left.citations ?? -1))

  const scholarDiagnostics = buildScholarDiagnostics(cvData, scholarData, scholarIndex, items)
  const metrics = buildPublicationMetrics(items, scholarData, scholarDiagnostics)
  const featured = items.filter((item) => item.featured).sort((left, right) => (right.citations ?? -1) - (left.citations ?? -1))

  const topics = [...new Set(items.flatMap((item) => item.topics))].sort((left, right) => left.localeCompare(right))
  const years = [...new Set(items.map((item) => item.year).filter(Number.isFinite))].sort((left, right) => right - left)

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
    topics,
    years,
    latest: items[0] ?? null,
    mostCited: [...items].sort((left, right) => (right.citations ?? -1) - (left.citations ?? -1))[0] ?? null,
    items,
  }
}

export function validatePublications(cvData, overrides, publications, researchEvidence = {}) {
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
      issues.warnings.push(`Author list is unknown for publication: "${item.title}"`)
    }

    if (item.citations === null) {
      issues.warnings.push(`Citation count is unknown for publication: "${item.title}"`)
    }
  }

  for (const [project, slugs] of Object.entries(researchEvidence)) {
    if (!Array.isArray(slugs)) {
      issues.errors.push(`Research evidence for "${project}" must be an array of publication slugs`)
      continue
    }
    for (const slug of slugs) {
      if (!publications.items.some((item) => item.slug === slug)) {
        issues.errors.push(`Research project "${project}" references unknown publication slug: "${slug}"`)
      }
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
    researchEvidencePath: path.join(rootDir, 'data', 'research-evidence.json'),
    researchPath: path.join(rootDir, 'data', 'research.json'),
    scholarPath: path.join(rootDir, 'site.data', 'scholar.json'),
    profilePath: path.join(rootDir, 'data', 'profile.json'),
    newsPath: path.join(rootDir, 'data', 'news.json'),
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
  const rawProfile = readJsonIfExists(paths.profilePath, null)
  const rawNews = readJsonIfExists(paths.newsPath, [])
  const fileExists = (relativePath) => fs.existsSync(path.join(paths.rootDir, relativePath))
  const profile = normalizeProfile(rawProfile, cv)
  profile.cvDocuments = profile.cvDocuments.map((document) => ({ ...document, available: fileExists(document.output) }))
  const news = normalizeNews(rawNews)
  const rawRankings = readJsonIfExists(path.join(paths.rootDir, 'data', 'journal-rankings.json'), null)
  const publications = buildPublications(cv, overrides, scholar, { selfName: profile.name, rankings: rawRankings })
  const rawResearch = readJsonIfExists(paths.researchPath, null)
  const legacyEvidence = rawResearch ? {} : readJsonIfExists(paths.researchEvidencePath, {})
  const researchEvidence = Array.isArray(rawResearch)
    ? Object.fromEntries(rawResearch.map((project) => [project?.id ?? project?.title ?? 'project', project?.publications ?? []]))
    : legacyEvidence
  const research = buildResearch(rawResearch, publications)
  const optional = loadOptionalSections((fileName) => readJsonIfExists(path.join(paths.rootDir, 'data', fileName), null))
  const validation = mergeIssues(
    ...optional.issues,
    validateRankings(rawRankings, publications.items.map((item) => item.venue)),
    validatePublications(cv, overrides, publications, researchEvidence),
    validateResearch(rawResearch),
    validateProfile(rawProfile, { fileExists }),
    validateNews(rawNews),
  )

  return {
    cv,
    profile,
    news,
    research,
    sections: optional.sections,
    publications,
    scholar,
    researchEvidence,
    validation,
  }
}

const RESEARCH_STATUSES = new Set(['published', 'ongoing'])
export const RESEARCH_DIAGRAMS = ['layers', 'nanoparticle', 'metasurface', 'lattice', 'waves', 'pipeline']
const SAFE_FIGURE = /^(https:\/\/|\/)[^\s"'<>]+$/

/** Resolve research projects' publication slugs to display records (unknown slugs are reported by validation). */
export function buildResearch(rawResearch, publications) {
  if (!Array.isArray(rawResearch)) return []
  const bySlug = new Map(publications.items.map((item) => [item.slug, item]))
  return rawResearch
    .filter((project) => project && typeof project === 'object' && project.title)
    .map((project) => ({
      id: String(project.id ?? slugify(project.title)),
      title: String(project.title),
      status: RESEARCH_STATUSES.has(project.status) ? project.status : 'ongoing',
      question: String(project.question ?? ''),
      approach: String(project.approach ?? ''),
      contribution: String(project.contribution ?? ''),
      methods: Array.isArray(project.methods) ? project.methods.map(String) : [],
      summary: String(project.summary ?? project.contribution ?? ''),
      // Visual: the owner's own figure (a path under public/ or an https URL), else a generated diagram.
      figure: SAFE_FIGURE.test(String(project.figure?.src ?? '')) ? { src: project.figure.src, alt: String(project.figure.alt ?? '') } : null,
      diagram: RESEARCH_DIAGRAMS.includes(project.diagram) ? project.diagram : '',
      publications: (Array.isArray(project.publications) ? project.publications : [])
        .map((slug) => bySlug.get(slug))
        .filter(Boolean)
        .map((item) => ({
          slug: item.slug,
          title: item.title,
          venue: item.venue,
          year: item.year,
          citations: item.citations,
          authorRole: item.authorRole,
          category: item.category,
          href: item.doiUrl || item.publisherUrl || item.scholarUrl,
        })),
    }))
}

export function validateResearch(rawResearch) {
  const issues = { errors: [], warnings: [] }
  if (rawResearch === null || rawResearch === undefined) return issues
  if (!Array.isArray(rawResearch)) {
    issues.errors.push('data/research.json must contain a JSON array of projects')
    return issues
  }
  const ids = new Set()
  rawResearch.forEach((project, index) => {
    if (!project || typeof project !== 'object' || !project.title) {
      issues.errors.push(`research[${index}] needs a title`)
      return
    }
    const id = String(project.id ?? slugify(project.title))
    if (ids.has(id)) issues.errors.push(`Duplicate research project id: "${id}"`)
    ids.add(id)
    if (!RESEARCH_STATUSES.has(project.status)) {
      issues.errors.push(`research "${id}" status must be "published" or "ongoing"`)
    }
    if (project.status === 'published' && !(project.publications ?? []).length) {
      issues.warnings.push(`research "${id}" is marked published but lists no publications`)
    }
    for (const field of ['question', 'approach', 'contribution']) {
      if (!String(project[field] ?? '').trim()) issues.warnings.push(`research "${id}" has an empty ${field}`)
    }
    if (project.diagram && !RESEARCH_DIAGRAMS.includes(project.diagram)) {
      issues.warnings.push(`research "${id}" diagram must be one of ${RESEARCH_DIAGRAMS.join(', ')}`)
    }
    if (project.figure) {
      if (!SAFE_FIGURE.test(String(project.figure.src ?? ''))) issues.errors.push(`research "${id}" figure.src must be a /path in public/ or an https URL`)
      if (!String(project.figure.alt ?? '').trim()) issues.warnings.push(`research "${id}" figure needs alt text`)
    }
  })
  return issues
}

export function mergeIssues(...issueSets) {
  return {
    errors: issueSets.flatMap((issues) => issues.errors),
    warnings: issueSets.flatMap((issues) => issues.warnings),
  }
}

/** Serialise JSON and skip the write when only generatedAt would change, keeping git diffs clean. */
export function writeJsonIfChanged(filePath, payload) {
  const next = JSON.stringify(payload, null, 2)
  if (fs.existsSync(filePath)) {
    const strip = (value) => value.replace(/\n\s*"generatedAt": "[^"]*",?/, '')
    if (strip(readText(filePath)) === strip(next)) return false
  }
  fs.writeFileSync(filePath, next)
  return true
}

export function writePortfolioData(options = {}) {
  const paths = resolvePortfolioPaths(options.rootDir)
  const portfolioData = loadPortfolioData(options)

  fs.mkdirSync(path.dirname(paths.cvOutPath), { recursive: true })
  const changed = [
    writeJsonIfChanged(paths.cvOutPath, portfolioData.cv) && paths.cvOutPath,
    writeJsonIfChanged(paths.publicationsOutPath, portfolioData.publications) && paths.publicationsOutPath,
    writeJsonIfChanged(paths.scholarDiagnosticsOutPath, portfolioData.publications.scholarDiagnostics) && paths.scholarDiagnosticsOutPath,
  ].filter(Boolean)

  return {
    ...portfolioData,
    paths,
    changed,
  }
}

const CV_SECTIONS = ['experience', 'education', 'skills', 'grants', 'publications', 'awards', 'certifications', 'references']
const REQUIRED_CV_SECTIONS = new Set(['experience', 'education', 'publications'])

/**
 * Per-section item counts for a parsed CV. An empty required section usually means
 * the TeX macro or section heading changed and the parser no longer recognises it.
 */
export function cvParseReport(cv) {
  const sections = Object.fromEntries(CV_SECTIONS.map((name) => [name, Array.isArray(cv?.[name]) ? cv[name].length : 0]))
  const problems = []
  if (!cv?.header?.name) problems.push('header name not found (expected {\\Huge \\bfseries \\color{primary} Name})')
  if (!cv?.header?.email) problems.push('header email not found (expected \\href{mailto:...})')
  for (const name of CV_SECTIONS) {
    if (REQUIRED_CV_SECTIONS.has(name) && sections[name] === 0) problems.push(`no ${name} entries parsed`)
  }
  for (const [index, entry] of (cv?.publications ?? []).entries()) {
    if (!entry.year || !entry.venue) problems.push(`publication #${index + 1} is missing year or venue: "${entry.title}"`)
  }
  return { sections, links: cv?.header?.links?.length ?? 0, problems }
}

/** Scholar title-matching table for every publication, sorted unmatched first. */
export function publicationMatchReport(publications) {
  const rows = publications.items.map((item) => ({
    title: item.title,
    year: item.year,
    citations: item.citations,
    matchType: item.scholarMatch?.matched ? item.scholarMatch.matchType : 'unmatched',
    scholarTitle: item.scholarMatch?.scholarTitle ?? '',
  }))
  rows.sort((left, right) => Number(left.matchType !== 'unmatched') - Number(right.matchType !== 'unmatched') || right.year - left.year)
  return {
    rows,
    matched: rows.filter((row) => row.matchType !== 'unmatched').length,
    total: rows.length,
    unmatchedScholarTitles: publications.scholarDiagnostics.unmatchedScholarTitles,
  }
}
