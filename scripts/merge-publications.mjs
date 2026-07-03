import fs from 'node:fs'
import path from 'node:path'

const rootDir = process.cwd()
const cvPath = path.join(rootDir, 'site.data', 'cv.json')
const scholarPath = path.join(rootDir, 'site.data', 'scholar.json')
const overridesPath = path.join(rootDir, 'data', 'publication-overrides.json')
const outPath = path.join(rootDir, 'site.data', 'publications.json')

function normalizeTitle(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '')
    .toLowerCase()
}

function slugify(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-')
    .toLowerCase()
}

const cv = JSON.parse(fs.readFileSync(cvPath, 'utf8'))
const scholar = JSON.parse(fs.readFileSync(scholarPath, 'utf8'))
const overrides = JSON.parse(fs.readFileSync(overridesPath, 'utf8'))

const overrideMap = new Map(overrides.map((entry) => [normalizeTitle(entry.title), entry]))
const scholarMap = new Map(scholar.papers.map((paper) => [normalizeTitle(paper.title), paper]))

const merged = cv.publications.map((publication) => {
  const key = normalizeTitle(publication.title)
  const override = overrideMap.get(key) ?? {}
  const scholarPaper = scholarMap.get(key) ?? {}
  const authors = override.authors ?? ['Minhaz Mahmood']

  return {
    slug: slugify(publication.title),
    title: publication.title,
    shortTitle: publication.title.split(':')[0],
    authors,
    authorsLabel: authors.join(', '),
    venue: publication.venue,
    year: publication.year,
    category: override.category ?? 'journal',
    doi: override.doi ?? '',
    publisherUrl: override.publisherUrl ?? publication.publisherUrl ?? '',
    doiUrl: override.doi ? `https://doi.org/${override.doi}` : '',
    scholarUrl: scholarPaper.scholarUrl ?? '',
    citations: scholarPaper.citations ?? 0,
    topics: override.topics ?? [],
    summary: override.summary ?? '',
    featured: Boolean(override.featured)
  }
})

merged.sort((left, right) => right.year - left.year || right.citations - left.citations)

const featured = merged
  .filter((entry) => entry.featured)
  .sort((left, right) => right.citations - left.citations)

const summary = {
  total: merged.length,
  byCategory: merged.reduce((accumulator, publication) => {
    accumulator[publication.category] = (accumulator[publication.category] ?? 0) + 1
    return accumulator
  }, {}),
  totalCitations: scholar.totalCitations,
  hIndex: scholar.hIndex,
  i10Index: scholar.i10Index,
  lastSyncedAt: scholar.lastSyncedAt
}

const publications = {
  generatedAt: new Date().toISOString(),
  source: {
    cv: 'CV_2026.tex',
    scholar: scholar.source,
    overrides: 'data/publication-overrides.json'
  },
  summary,
  featured,
  items: merged
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, JSON.stringify(publications, null, 2))

console.log(`Wrote ${path.relative(rootDir, outPath)}`)
