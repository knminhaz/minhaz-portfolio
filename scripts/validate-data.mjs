// Validate portfolio data without writing anything.
//
// Usage: node scripts/validate-data.mjs [--strict] [--json]
//   --strict  treat warnings as errors (use before a release / job application push)
//   --json    print a machine-readable report (for CI annotations or scripts)
import path from 'node:path'
import { loadPortfolioData } from '../lib/academic-data/build-site-data.mjs'

const args = new Set(process.argv.slice(2))
const strict = args.has('--strict')
const asJson = args.has('--json')

let validation
try {
  ;({ validation } = loadPortfolioData({ rootDir: path.resolve(process.cwd()) }))
} catch (error) {
  validation = { errors: [error.message], warnings: [] }
}

const failed = validation.errors.length > 0 || (strict && validation.warnings.length > 0)

if (asJson) {
  console.log(JSON.stringify({ ok: !failed, strict, ...validation }, null, 2))
  process.exit(failed ? 1 : 0)
}

if (validation.warnings.length) {
  console.warn(strict ? 'Data warnings (strict mode: treated as errors):' : 'Data warnings:')
  for (const warning of validation.warnings) {
    console.warn(`- ${warning}`)
  }
}

if (validation.errors.length) {
  console.error('Data validation failed:')
  for (const error of validation.errors) {
    console.error(`- ${error}`)
  }
}

if (failed) process.exit(1)

console.log(`Portfolio data validation passed${validation.warnings.length ? ` with ${validation.warnings.length} warning(s)` : ''}.`)
