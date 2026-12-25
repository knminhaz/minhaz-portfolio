// Wrapper around scripts/sync_scholar.py: finds Python, forwards options, explains the
// outcome and (with --build) regenerates site data after a successful sync.
//
// Usage: node scripts/sync-scholar.mjs [--build] [sync_scholar.py options...]
//   --build      run `build-site-data.mjs --pdf=skip` after a fresh sync
//   --mode, --dry-run, --browser, --no-cache-fallback, ... are passed to sync_scholar.py
// Environment: PYTHON, SCHOLAR_AUTHOR_ID, SCHOLAR_PROFILE_URL, SCHOLAR_SYNC_MODE,
//              SCHOLAR_IMPORT_PATH, SCHOLAR_SNAPSHOT_PATH, SCHOLAR_BROWSER=1
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const DEFAULT_AUTHOR_ID = 'yMHoydQAAAAJ'
const rootDir = process.cwd()
const forwarded = process.argv.slice(2)

if (forwarded.includes('--help') || forwarded.includes('-h')) {
  console.log(`Usage: npm run data:sync-scholar -- [--build] [options]

  --build              regenerate site.data after a fresh sync
  --mode <m>           auto | import | live | cache   (default auto)
  --dry-run            fetch and validate, write nothing
  --browser            visible Chrome fallback when headless access is blocked
  --no-cache-fallback  fail instead of writing cached data

Exit codes: 0 fresh sync (or explicit cache mode), 1 fell back to cache or failed.`)
  process.exit(0)
}

const build = forwarded.includes('--build')
const passThrough = forwarded.filter((argument) => argument !== '--build')
const extraArgs = []
if (process.env.SCHOLAR_SYNC_MODE && !passThrough.includes('--mode')) extraArgs.push('--mode', process.env.SCHOLAR_SYNC_MODE)
if (process.env.SCHOLAR_IMPORT_PATH) extraArgs.push('--import-path', process.env.SCHOLAR_IMPORT_PATH)
if (process.env.SCHOLAR_SNAPSHOT_PATH) extraArgs.push('--snapshot-source', process.env.SCHOLAR_SNAPSHOT_PATH)
if (['1', 'true'].includes(process.env.SCHOLAR_BROWSER ?? '') && !passThrough.includes('--browser')) extraArgs.push('--browser')

const authorId = process.env.SCHOLAR_AUTHOR_ID || DEFAULT_AUTHOR_ID
const scriptArgs = [
  path.join('scripts', 'sync_scholar.py'),
  '--author-id', authorId,
  '--profile-url', process.env.SCHOLAR_PROFILE_URL || `https://scholar.google.com/citations?hl=en&user=${authorId}`,
  '--out', path.join('site.data', 'scholar.json'),
  '--cache', path.join('site.data', 'scholar.cache.json'),
  ...extraArgs,
  ...passThrough,
]

const candidates = process.env.PYTHON ? [[process.env.PYTHON, []]] : [['python', []], ['python3', []], ['py', ['-3']]]
let result = null
for (const [command, prefix] of candidates) {
  result = spawnSync(command, [...prefix, ...scriptArgs], { cwd: rootDir, stdio: 'inherit' })
  if (result.error?.code !== 'ENOENT') break
}

if (!result || result.error) {
  console.error(result?.error?.code === 'ENOENT'
    ? 'Python was not found. Install Python 3.11+ and run `pip install -r requirements.txt`, or set PYTHON=/path/to/python.'
    : `Could not start Python: ${result?.error?.message}`)
  process.exit(1)
}

const status = result.status ?? 1
const dryRun = passThrough.includes('--dry-run')
if (status === 0) {
  if (build && !dryRun) {
    const rebuilt = spawnSync(process.execPath, [path.join('scripts', 'build-site-data.mjs'), '--pdf=skip'], { cwd: rootDir, stdio: 'inherit' })
    process.exit(rebuilt.status ?? 1)
  }
  if (!dryRun) console.log('Scholar snapshot updated. Run `npm run data:build` (or pass --build) to refresh the site data.')
} else {
  console.error(
    '\nScholar sync did not produce a fresh snapshot. If Google Scholar showed a CAPTCHA, wait and retry, ' +
      'or run `npm run data:sync-scholar:browser` to load the profile in a visible browser. The site keeps the last good data.'
  )
}
process.exit(status)
