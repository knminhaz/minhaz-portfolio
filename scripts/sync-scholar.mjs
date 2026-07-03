import { spawnSync } from 'node:child_process'
import path from 'node:path'

const rootDir = process.cwd()
const python = process.env.PYTHON || 'python'
const extraArgs = []

if (process.env.SCHOLAR_SYNC_MODE) {
  extraArgs.push('--mode', process.env.SCHOLAR_SYNC_MODE)
}

if (process.env.SCHOLAR_IMPORT_PATH) {
  extraArgs.push('--import-path', process.env.SCHOLAR_IMPORT_PATH)
}

if (process.env.SCHOLAR_SNAPSHOT_PATH) {
  extraArgs.push('--snapshot-source', process.env.SCHOLAR_SNAPSHOT_PATH)
}

if (process.env.SCHOLAR_BROWSER === '1' || process.env.SCHOLAR_BROWSER === 'true') {
  extraArgs.push('--browser')
}

const args = [
  path.join('scripts', 'sync_scholar.py'),
  '--author-id',
  process.env.SCHOLAR_AUTHOR_ID || 'yMHoydQAAAAJ',
  '--profile-url',
  process.env.SCHOLAR_PROFILE_URL || 'https://scholar.google.com/citations?hl=en&user=yMHoydQAAAAJ',
  '--out',
  path.join('site.data', 'scholar.json'),
  '--cache',
  path.join('site.data', 'scholar.cache.json'),
  ...extraArgs,
  ...process.argv.slice(2)
]

const result = spawnSync(python, args, {
  cwd: rootDir,
  stdio: 'inherit'
})

process.exit(result.status ?? 1)
