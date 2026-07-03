import fs from 'node:fs'
import path from 'node:path'
import { cleanLatex, getEmptyCvData, normalizeTitle, parseCvTex, slugify } from './parse-cv-tex.mjs'

const DEFAULT_ROOT_DIR = process.cwd()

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

function buildScholarIndex(scholarData) {
  const papers = Array.isArray(scholarData?.papers) ? scholarData.papers : []
  return new Map(
    papers
      .filter((paper) => paper?.title)
      .map((paper) => [
        normalizeTitle(paper.title),
        {
          title: cleanLatex(paper.title),
          citations: Number(paper.citations ?? 0),
          year: Number.isFinite(Number(paper.year)) ? Number(paper.year) : null,
          scholarUrl: paper.scholarUrl ?? '',
        },
      ])
  )
}

function deriveCategory(venue) {
  const normalizedVenue = venue.toLowerCase()
  if (normalizedVenue.includes('research square') || normalizedVenue.includes('preprint')) return 'preprint'
  return 'journal'
}

function buildPublicationMetrics(items, scholarData) {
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
  }
}

function buildPublications(cvData, overrides, scholarData) {
  const overrideMap = new Map(
    overrides
      .filter((entry) => entry?.title)
      .map((entry) => [normalizeTitle(entry.title), entry])
  )
  const scholarMap = buildScholarIndex(scholarData)

  const items = cvData.publications.map((publication) => {
    const key = publication.key || normalizeTitle(publication.title)
    const override = overrideMap.get(key) ?? {}
    const scholarRecord = scholarMap.get(key) ?? {}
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
    }
  })

  items.sort((left, right) => right.year - left.year || right.citations - left.citations)

  const metrics = buildPublicationMetrics(items, scholarData)
  const featured = items.filter((item) => item.featured).sort((left, right) => right.citations - left.citations)

  return {
    generatedAt: new Date().toISOString(),
    source: {
      cv: 'CV_2026.tex',
      scholar: scholarData?.source ?? 'local_seed',
      overrides: 'data/publication-overrides.json',
    },
    summary: metrics,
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
      issues.errors.push(`Duplicate publication title in CV_2026.tex: "${publication.title}"`)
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
      issues.warnings.push(`Override did not match a publication in CV_2026.tex: "${entry.title}"`)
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

  return issues
}

export function resolvePortfolioPaths(rootDir = DEFAULT_ROOT_DIR) {
  return {
    rootDir,
    texPath: path.join(rootDir, 'CV_2026.tex'),
    overridesPath: path.join(rootDir, 'data', 'publication-overrides.json'),
    scholarPath: path.join(rootDir, 'site.data', 'scholar.json'),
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

  return {
    ...portfolioData,
    paths,
  }
}
