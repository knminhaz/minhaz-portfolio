import path from 'node:path'
import { loadPortfolioData } from '../lib/academic-data/build-site-data.mjs'

const { validation } = loadPortfolioData({
  rootDir: path.resolve(process.cwd()),
})

if (validation.warnings.length) {
  console.warn('Data warnings:')
  for (const warning of validation.warnings) {
    console.warn(`- ${warning}`)
  }
}

if (validation.errors.length) {
  console.error('Data validation failed:')
  for (const error of validation.errors) {
    console.error(`- ${error}`)
  }
  process.exit(1)
}

console.log('Portfolio data validation passed.')
