import fs from 'node:fs'
import path from 'node:path'
import { loadPortfolioData, resolvePortfolioPaths } from '../lib/academic-data/build-site-data.mjs'

const rootDir = path.resolve(process.cwd())
const { cv, validation } = loadPortfolioData({ rootDir })
const { cvOutPath } = resolvePortfolioPaths(rootDir)

fs.mkdirSync(path.dirname(cvOutPath), { recursive: true })
fs.writeFileSync(cvOutPath, JSON.stringify(cv, null, 2))

console.log(`Wrote ${path.relative(rootDir, cvOutPath)}`)

if (validation.warnings.length) {
  console.warn(`Warnings: ${validation.warnings.length}`)
}
