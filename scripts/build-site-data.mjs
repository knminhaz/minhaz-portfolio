// Regenerate site.data/*.json from the CV TeX, overrides and Scholar snapshot,
// then (optionally) compile the CV PDFs listed in data/profile.json.
//
// Usage: node scripts/build-site-data.mjs [--pdf=auto|required|skip]
//   auto (default)  compile when a TeX engine exists, otherwise keep committed PDFs
//   required        fail when no TeX engine exists or a compile fails (CI release)
//   skip            never compile (fast local data refresh)
// The CV_PDF_MODE environment variable sets the same option.
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { writePortfolioData } from '../lib/academic-data/build-site-data.mjs'

const PDF_MODES = new Set(['auto', 'required', 'skip'])

function readPdfMode(argv) {
  const flag = argv.find((argument) => argument.startsWith('--pdf='))
  const mode = flag ? flag.slice('--pdf='.length) : process.env.CV_PDF_MODE || 'auto'
  if (!PDF_MODES.has(mode)) {
    console.error(`Unknown PDF mode "${mode}". Use one of: ${[...PDF_MODES].join(', ')}`)
    process.exit(2)
  }
  return mode
}

function renderCvPdfs(rootDir, mode) {
  if (mode === 'skip') {
    console.log('CV PDF compile skipped (--pdf=skip).')
    return
  }

  const script = path.join(rootDir, 'scripts', 'render_cv_pdf.py')
  const candidates = process.env.PYTHON ? [[process.env.PYTHON, []]] : [['python', []], ['python3', []], ['py', ['-3']]]

  for (const [command, prefix] of candidates) {
    const result = spawnSync(command, [...prefix, script, '--mode', mode], { cwd: rootDir, stdio: 'inherit' })
    if (result.error?.code === 'ENOENT') continue
    if (result.error) throw result.error
    if (result.status !== 0) {
      throw new Error(`CV PDF generation failed (exit ${result.status}). Existing PDFs were left untouched.`)
    }
    return
  }

  if (mode === 'required') throw new Error('CV PDF generation failed: Python is unavailable.')
  console.warn('WARNING: Python is unavailable; keeping committed CV PDFs unchanged.')
}

const rootDir = path.resolve(process.cwd())
const pdfMode = readPdfMode(process.argv.slice(2))
const { cv, profile, publications, validation, paths, changed } = writePortfolioData({ rootDir })

if (validation.errors.length) {
  console.error(`Portfolio data validation failed:\n${validation.errors.map((error) => `- ${error}`).join('\n')}`)
  process.exit(1)
}

renderCvPdfs(rootDir, pdfMode)

for (const filePath of [paths.cvOutPath, paths.publicationsOutPath, paths.scholarDiagnosticsOutPath]) {
  const state = changed.includes(filePath) ? 'Wrote' : 'Unchanged'
  console.log(`${state} ${path.relative(rootDir, filePath)}`)
}

const summary = publications.summary
console.log(
  `Prepared ${summary.total} publications (${summary.firstAuthorCount} first-author), ` +
    `${summary.totalCitations ?? 'unknown'} citations, h-index ${summary.hIndex ?? 'unknown'} for ${profile.name || cv.header.name} ` +
    `[${profile.roleTitle}; Scholar status: ${summary.syncStatus}]`
)

if (validation.warnings.length) {
  console.warn(`Warnings: ${validation.warnings.length}`)
  for (const warning of validation.warnings) {
    console.warn(`- ${warning}`)
  }
}
