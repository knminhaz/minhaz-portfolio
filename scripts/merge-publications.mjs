// Merge CV publications, overrides and the Scholar snapshot into site.data/publications.json.
//
// Usage: node scripts/merge-publications.mjs [--report] [--json] [--dry-run]
//   --report   print the Scholar title-matching table (which papers got citation counts)
//   --json     print the merged publications JSON to stdout instead of writing it
//   --dry-run  merge and validate, write nothing
import fs from 'node:fs'
import path from 'node:path'
import { loadPortfolioData, publicationMatchReport, resolvePortfolioPaths, writeJsonIfChanged } from '../lib/academic-data/build-site-data.mjs'

const args = new Set(process.argv.slice(2))
const unknown = [...args].filter((argument) => !['--report', '--json', '--dry-run'].includes(argument))
if (unknown.length) {
  console.error(`Unknown option(s): ${unknown.join(', ')}`)
  process.exit(2)
}

try {
  const rootDir = path.resolve(process.cwd())
  const { publications, validation } = loadPortfolioData({ rootDir })
  const { publicationsOutPath } = resolvePortfolioPaths(rootDir)
  const log = args.has('--json') ? console.error : console.log

  if (args.has('--json')) {
    console.log(JSON.stringify(publications, null, 2))
  } else if (!args.has('--dry-run')) {
    fs.mkdirSync(path.dirname(publicationsOutPath), { recursive: true })
    const changed = writeJsonIfChanged(publicationsOutPath, publications)
    log(`${changed ? 'Wrote' : 'Unchanged'} ${path.relative(rootDir, publicationsOutPath)}`)
  }

  const summary = publications.summary
  log(
    `Merged ${summary.total} publications (${summary.firstAuthorCount} first-author, ${summary.journalCount} journal, ` +
      `${summary.preprintCount} preprint); ${summary.totalCitations ?? 'unknown'} citations, h-index ${summary.hIndex ?? 'unknown'}`
  )

  if (args.has('--report')) {
    const report = publicationMatchReport(publications)
    log(`\nScholar matching: ${report.matched}/${report.total} CV publications matched`)
    for (const row of report.rows) {
      const citations = row.citations === null ? '   ?' : String(row.citations).padStart(4)
      log(`  ${row.matchType.padEnd(13)} ${row.year} ${citations}  ${row.title.slice(0, 90)}`)
    }
    if (report.unmatchedScholarTitles.length) {
      log('\nOn Scholar but not in the CV TeX (add with `npm run pub:add -- <DOI>` if they are yours):')
      for (const title of report.unmatchedScholarTitles) log(`  - ${title}`)
    }
  }

  if (validation.errors.length) {
    console.error(`\nValidation errors (${validation.errors.length}):`)
    for (const error of validation.errors) console.error(`- ${error}`)
    process.exit(1)
  }
  if (validation.warnings.length) console.warn(`\nWarnings: ${validation.warnings.length} (run npm run data:validate for details)`)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
