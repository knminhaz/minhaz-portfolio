import fs from 'node:fs'
import path from 'node:path'
import { loadPortfolioData, resolvePortfolioPaths } from '../lib/academic-data/build-site-data.mjs'

const rootDir = path.resolve(process.cwd())
const { publications, validation } = loadPortfolioData({ rootDir })
const { publicationsOutPath } = resolvePortfolioPaths(rootDir)

fs.mkdirSync(path.dirname(publicationsOutPath), { recursive: true })
fs.writeFileSync(publicationsOutPath, JSON.stringify(publications, null, 2))

console.log(`Wrote ${path.relative(rootDir, publicationsOutPath)}`)
console.log(
  `Merged ${publications.items.length} publications with ${publications.summary.totalCitations} citations`
)

if (validation.warnings.length) {
  console.warn(`Warnings: ${validation.warnings.length}`)
  for (const warning of validation.warnings) {
    console.warn(`- ${warning}`)
  }
}
