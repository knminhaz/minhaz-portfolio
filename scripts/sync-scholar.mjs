import { spawnSync } from 'node:child_process'
import path from 'node:path'

const rootDir = process.cwd()
const python = process.env.PYTHON || 'python'
const args = [
  path.join('scripts', 'sync_scholar.py'),
  '--author-id',
  process.env.SCHOLAR_AUTHOR_ID || 'yMHoydQAAAAJ',
  '--profile-url',
  process.env.SCHOLAR_PROFILE_URL || 'https://scholar.google.com/citations?hl=en&user=yMHoydQAAAAJ',
  '--out',
  path.join('site.data', 'scholar.json'),
  '--cache',
  path.join('site.data', 'scholar.json'),
  '--snapshot-source',
  'combined_scripts.txt',
  ...process.argv.slice(2)
]

const result = spawnSync(python, args, {
  cwd: rootDir,
  stdio: 'inherit'
})

process.exit(result.status ?? 1)
