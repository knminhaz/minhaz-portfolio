// Parse the CV TeX into site.data/cv.json and report what the parser recognised.
//
// Usage: node scripts/extract-cv.mjs [--source path/to/cv.tex] [--stdout] [--check]
//   --source  parse another TeX file (e.g. a draft) instead of assets/CV_2026.tex
//   --stdout  print the JSON instead of writing site.data/cv.json
//   --check   write nothing; exit 1 if a required section parsed empty (use after editing the TeX)
import fs from 'node:fs'
import path from 'node:path'
import { cvParseReport, resolvePortfolioPaths, writeJsonIfChanged } from '../lib/academic-data/build-site-data.mjs'
import { parseCvTex } from '../lib/academic-data/parse-cv-tex.mjs'

function parseArgs(argv) {
  const options = { source: '', stdout: false, check: false }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--source') options.source = argv[++index] ?? ''
    else if (argument === '--stdout') options.stdout = true
    else if (argument === '--check') options.check = true
    else throw new Error(`Unknown option: ${argument}`)
  }
  return options
}

try {
  const options = parseArgs(process.argv.slice(2))
  const rootDir = path.resolve(process.cwd())
  const paths = resolvePortfolioPaths(rootDir)
  const texPath = options.source ? path.resolve(options.source) : paths.texPath
  if (!fs.existsSync(texPath)) throw new Error(`CV TeX not found: ${texPath}`)

  const cv = parseCvTex(fs.readFileSync(texPath, 'utf8'))
  const report = cvParseReport(cv)

  if (options.stdout) {
    console.log(JSON.stringify(cv, null, 2))
  } else if (!options.check) {
    fs.mkdirSync(path.dirname(paths.cvOutPath), { recursive: true })
    const changed = writeJsonIfChanged(paths.cvOutPath, cv)
    console.log(`${changed ? 'Wrote' : 'Unchanged'} ${path.relative(rootDir, paths.cvOutPath)} from ${path.relative(rootDir, texPath)}`)
  }

  const log = options.stdout ? console.error : console.log
  log(`Parsed: ${Object.entries(report.sections).map(([name, count]) => `${name} ${count}`).join(', ')}, profile links ${report.links}`)
  if (report.problems.length) {
    console.warn(`Parser problems (${report.problems.length}):`)
    for (const problem of report.problems) console.warn(`- ${problem}`)
    if (options.check) process.exit(1)
  }
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
