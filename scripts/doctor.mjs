// Check the local toolchain and configuration; prints what to fix, changes nothing.
// Usage: npm run doctor
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { loadPortfolioData } from '../lib/academic-data/build-site-data.mjs'

const rootDir = path.resolve(process.cwd())
const results = []

function check(label, ok, detail, fix = '') {
  results.push({ label, ok, detail, fix })
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' })
  return result.error ? null : { status: result.status, out: `${result.stdout}${result.stderr}`.trim() }
}

const nodeMajor = Number(process.versions.node.split('.')[0])
check('Node.js', nodeMajor >= 20, `v${process.versions.node}`, 'Install Node.js 20 or newer')

const python = ['python', 'python3', 'py'].map((command) => ({ command, result: run(command, ['--version']) })).find((entry) => entry.result?.status === 0)
check('Python', Boolean(python), python ? `${python.command}: ${python.result.out}` : 'not found', 'Install Python 3.11+ (needed for Scholar sync and CV PDF builds)')

if (python) {
  const modules = run(python.command, ['-c', 'import importlib.util as u;print(",".join(m for m in ("bs4","requests","scholarly","selenium") if u.find_spec(m) is None))'])
  const missing = modules?.out ?? ''
  check('Python packages', !missing.includes('bs4') && !missing.includes('requests'), missing ? `missing: ${missing}` : 'bs4, requests, scholarly, selenium', 'pip install -r requirements.txt')
  const tex = run(python.command, [path.join('scripts', 'render_cv_pdf.py'), '--check'])
  check('TeX compiler', Boolean(tex?.out.includes('TeX compiler: ') && !tex.out.includes('not found')), tex?.out.split('\n')[0] ?? 'unknown',
    'Optional locally: CI compiles the CV with Tectonic. Install Tectonic (https://tectonic-typesetting.github.io) to build PDFs here.')
}

const git = run('git', ['remote', '-v'])
check('Git remote', Boolean(git?.out), git?.out ? git.out.split('\n')[0] : 'no remote configured', 'Create a GitHub repository and `git remote add origin <url>` to enable automatic deploys')

try {
  const { profile, validation, publications } = loadPortfolioData({ rootDir })
  check('Portfolio data', validation.errors.length === 0, `${publications.items.length} publications, ${validation.errors.length} errors, ${validation.warnings.length} warnings`, 'Run npm run data:validate for details')
  check('Public site URL', Boolean(profile.site.url), profile.site.url || 'profile.site.url is empty', 'Set site.url in data/profile.json once you know your domain (enables sitemap, canonical URLs, social previews)')
  check('CV PDFs', profile.cvDocuments.every((document) => document.available), profile.cvDocuments.map((document) => `${document.fileName}: ${document.available ? 'ok' : 'missing'}`).join(', '), 'npm run data:render-cv-pdf')
  check('Scholar snapshot', publications.summary.syncStatus === 'fresh', `status ${publications.summary.syncStatus}, last synced ${publications.summary.lastSyncedAt ?? 'never'}`, 'npm run data:sync-scholar (or let the weekly GitHub workflow do it)')
} catch (error) {
  check('Portfolio data', false, error.message, 'Fix the JSON/TeX error above')
}

for (const { label, ok, detail, fix } of results) {
  console.log(`${ok ? 'OK  ' : 'WARN'}  ${label.padEnd(18)} ${detail}`)
  if (!ok && fix) console.log(`      ${' '.repeat(18)} -> ${fix}`)
}
