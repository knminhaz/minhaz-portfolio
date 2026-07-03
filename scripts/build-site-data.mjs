import path from 'node:path'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { writePortfolioData } from '../lib/academic-data/build-site-data.mjs'

const { cv, publications, validation, paths } = writePortfolioData({
  rootDir: path.resolve(process.cwd()),
})

const pdfOutPath = path.join(paths.rootDir, 'assets', 'CV_2026.pdf')
const pdfScriptPath = path.join(paths.rootDir, 'scripts', 'render_cv_pdf.py')

function renderCvPdf() {
  const attempts = [
    ['python', [pdfScriptPath]],
    ['py', ['-3', pdfScriptPath]],
  ]

  for (const [command, args] of attempts) {
    try {
      const output = execFileSync(command, args, {
        cwd: paths.rootDir,
        encoding: 'utf-8',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      if (output.trim()) console.log(output.trim())
      return
    } catch (error) {
      continue
    }
  }

  if (fs.existsSync(pdfOutPath)) {
    console.warn('Warning: CV PDF generation skipped; keeping existing assets/CV_2026.pdf artifact.')
    return
  }

  throw new Error('CV PDF generation failed and no existing assets/CV_2026.pdf artifact is available.')
}

renderCvPdf()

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
