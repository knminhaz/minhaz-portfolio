// Add a new paper from its DOI: fetches Crossref metadata, appends an entry to
// data/publication-overrides.json and inserts the \item line into the CV TeX.
//
// Usage:
//   npm run pub:add -- 10.1016/j.solener.2026.123456
//   npm run pub:add -- <doi> --topics "Perovskite solar cells, ETL" --summary "One-sentence summary." --featured
//   npm run pub:add -- <doi> --dry-run     # print what would change, write nothing
//   npm run pub:add -- <doi> --no-tex      # update overrides only
// Optional: CROSSREF_MAILTO=you@example.org joins Crossref's polite pool (faster, more reliable).
import fs from 'node:fs'
import path from 'node:path'
import { loadPortfolioData, resolvePortfolioPaths } from '../lib/academic-data/build-site-data.mjs'
import { crossrefToOverride, findDuplicate, insertTexItem, isDoi, normalizeDoi, texItemFor } from '../lib/academic-data/crossref.mjs'

function parseArgs(argv) {
  const options = { doi: '', topics: [], summary: '', featured: false, dryRun: false, tex: true }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--topics') options.topics = String(argv[++index] ?? '').split(',').map((topic) => topic.trim()).filter(Boolean)
    else if (argument === '--summary') options.summary = String(argv[++index] ?? '').trim()
    else if (argument === '--featured') options.featured = true
    else if (argument === '--dry-run') options.dryRun = true
    else if (argument === '--no-tex') options.tex = false
    else if (!argument.startsWith('--')) options.doi = argument
    else throw new Error(`Unknown option: ${argument}`)
  }
  return options
}

async function fetchCrossref(doi) {
  const mailto = process.env.CROSSREF_MAILTO
  const userAgent = `academic-portfolio-maintenance/1.0${mailto ? ` (mailto:${mailto})` : ''}`
  const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
    headers: { 'User-Agent': userAgent, Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  })
  if (response.status === 404) throw new Error(`Crossref has no record for DOI ${doi}. Check the DOI or add the entry by hand.`)
  if (!response.ok) throw new Error(`Crossref request failed: HTTP ${response.status}`)
  const body = await response.json()
  return body.message
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (!isDoi(options.doi)) {
    console.error('Usage: npm run pub:add -- <DOI> [--topics "a, b"] [--summary "..."] [--featured] [--dry-run] [--no-tex]')
    process.exit(2)
  }

  const rootDir = path.resolve(process.cwd())
  const paths = resolvePortfolioPaths(rootDir)
  const { cv, profile } = loadPortfolioData({ rootDir })
  const overrides = fs.existsSync(paths.overridesPath) ? JSON.parse(fs.readFileSync(paths.overridesPath, 'utf8')) : []

  const doi = normalizeDoi(options.doi)
  console.log(`Fetching Crossref metadata for ${doi} ...`)
  const message = await fetchCrossref(doi)
  const entry = crossrefToOverride(message, { selfName: profile.name, topics: options.topics, summary: options.summary })
  if (options.featured) entry.featured = true
  if (!entry.year) throw new Error('Crossref record has no publication year; add the entry by hand.')

  const duplicate = findDuplicate(entry, overrides, cv.publications)
  const texLine = texItemFor(entry)

  console.log(`\nTitle:   ${entry.title}\nVenue:   ${entry.venue} (${entry.year})\nAuthors: ${entry.authors.join(', ') || 'unknown'}`)
  if (!entry.authors.some((author) => author === profile.name)) {
    console.warn(`WARNING: ${profile.name} was not recognised in the author list; check the authors before publishing.`)
  }

  if (duplicate.override) console.log('\nOverride already exists; publication-overrides.json left unchanged.')
  if (duplicate.inCv) console.log('Publication already listed in the CV TeX; TeX left unchanged.')

  if (options.dryRun) {
    console.log('\n--dry-run: nothing written.')
    if (!duplicate.override) console.log(`\nOverride entry:\n${JSON.stringify(entry, null, 2)}`)
    if (options.tex && !duplicate.inCv) console.log(`\nTeX line:\n${texLine}`)
    return
  }

  if (!duplicate.override) {
    fs.writeFileSync(paths.overridesPath, `${JSON.stringify([entry, ...overrides], null, 2)}\n`)
    console.log(`\nAdded entry to ${path.relative(rootDir, paths.overridesPath)}`)
  }

  if (options.tex && !duplicate.inCv) {
    const tex = fs.readFileSync(paths.texPath, 'utf8')
    fs.writeFileSync(paths.texPath, insertTexItem(tex, texLine))
    console.log(`Inserted the paper at the top of the Publications list in ${path.relative(rootDir, paths.texPath)}`)
  } else if (!options.tex) {
    console.log(`\nAdd this line to the Publications list of your CV TeX:\n${texLine}`)
  }

  console.log('\nNext: link it to a theme in data/research.json if relevant, then run `npm run check` and commit.')
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
