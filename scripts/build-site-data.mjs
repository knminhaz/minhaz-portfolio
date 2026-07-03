import path from 'node:path'
import { writePortfolioData } from '../lib/academic-data/build-site-data.mjs'

const { cv, publications, validation, paths } = writePortfolioData({
  rootDir: path.resolve(process.cwd()),
})

console.log(`Wrote ${path.relative(paths.rootDir, paths.cvOutPath)}`)
console.log(`Wrote ${path.relative(paths.rootDir, paths.publicationsOutPath)}`)
console.log(
  `Prepared ${publications.items.length} publications with ${publications.summary.totalCitations} citations from ${cv.header.name}`
)

if (validation.warnings.length) {
  console.warn(`Warnings: ${validation.warnings.length}`)
  for (const warning of validation.warnings) {
    console.warn(`- ${warning}`)
  }
}
