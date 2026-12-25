// Replace incomplete author lists ("... et al.") in data/publication-overrides.json with the
// full list registered at Crossref. Complete lists are left alone unless --all is given.
//
// Usage: npm run pub:authors -- [--dry-run] [--all]
import fs from 'node:fs'
import path from 'node:path'
import { loadPortfolioData, resolvePortfolioPaths } from '../lib/academic-data/build-site-data.mjs'
import { formatAuthors, normalizeDoi } from '../lib/academic-data/crossref.mjs'
import { fetchCrossref } from '../lib/academic-data/crossref-client.mjs'

const args = new Set(process.argv.slice(2))
const rootDir = path.resolve(process.cwd())
const { overridesPath } = resolvePortfolioPaths(rootDir)
const { profile } = loadPortfolioData({ rootDir })
const overrides = JSON.parse(fs.readFileSync(overridesPath, 'utf8'))
const isIncomplete = (entry) => !entry.authors?.length || entry.authors.some((author) => /^et\s+al\.?$/i.test(author.trim()))

const targets = overrides.filter((entry) => entry.doi && (args.has('--all') || isIncomplete(entry)))
// One request at a time: Crossref answers parallel bursts with HTTP 429.
const results = []
for (const entry of targets) {
  results.push(...(await Promise.allSettled([fetchCrossref(normalizeDoi(entry.doi))])))
}

let failed = 0
let changed = 0
results.forEach((result, index) => {
  const entry = targets[index]
  if (result.status === 'rejected') {
    failed += 1
    console.error(`FAILED  ${entry.title}\n        ${result.reason.message}`)
    return
  }
  const authors = formatAuthors(result.value.author, profile.name)
  if (!authors.includes(profile.name)) {
    failed += 1
    console.error(`SKIPPED ${entry.title}\n        ${profile.name} is not in the Crossref author list: ${authors.join(', ') || 'empty'}`)
    return
  }
  if (JSON.stringify(authors) === JSON.stringify(entry.authors)) return
  console.log(`${entry.title}\n        ${authors.join(', ')}`)
  entry.authors = authors
  changed += 1
})

if (changed && !args.has('--dry-run')) fs.writeFileSync(overridesPath, `${JSON.stringify(overrides, null, 2)}\n`)
console.log(`\n${changed} author list(s) ${args.has('--dry-run') ? 'would change' : 'updated'}, ${failed} problem(s).`)
process.exitCode = failed ? 1 : 0
