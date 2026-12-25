// Report (or wait for) the GitHub Actions runs for a commit, then check the live site.
// Uses the public GitHub API without a token (60 requests/hour), so polling is gentle.
//
// Usage: node scripts/deploy-status.mjs [--wait] [--sha <commit>] [--timeout <minutes>]
// Exit codes: 0 all runs succeeded, 1 a run failed, 2 no runs found / timed out / API error.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const POLL_SECONDS = 20

/** "owner/repo" from an HTTPS or SSH GitHub remote URL, or null. */
export function parseGitHubRepo(remoteUrl) {
  const match = String(remoteUrl ?? '').trim().match(/github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i)
  return match ? `${match[1]}/${match[2]}` : null
}

/** Collapse workflow runs into one state: running, success, failure or none. */
export function summarizeRuns(runs) {
  if (!runs?.length) return { state: 'none', lines: [] }
  const lines = runs.map((run) => `${run.name}: ${run.status === 'completed' ? run.conclusion : run.status}`)
  if (runs.some((run) => run.status !== 'completed')) return { state: 'running', lines }
  const ok = runs.every((run) => ['success', 'skipped', 'neutral'].includes(run.conclusion))
  return { state: ok ? 'success' : 'failure', lines }
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

async function fetchRuns(repo, sha) {
  const response = await fetch(`https://api.github.com/repos/${repo}/actions/runs?head_sha=${sha}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-deploy-status' },
  })
  if (response.status === 403 || response.status === 429) {
    throw new Error('GitHub API rate limit reached (60 requests/hour without a token). Try again later or check the Actions tab.')
  }
  if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}`)
  return (await response.json()).workflow_runs ?? []
}

function siteUrl() {
  try {
    const profile = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'profile.json'), 'utf8'))
    return String(profile.site?.url ?? '').replace(/\/+$/, '')
  } catch (error) {
    console.warn(`Could not read data/profile.json: ${error.message}`)
    return ''
  }
}

async function checkLiveSite(url) {
  if (!url) return
  const pages = ['/', '/research', '/publications', '/cv']
  for (const page of pages) {
    try {
      const response = await fetch(`${url}${page}`, { method: 'HEAD' })
      console.log(`  ${response.status}  ${url}${page}`)
    } catch (error) {
      console.log(`  error  ${url}${page} (${error.message})`)
    }
  }
}

async function main() {
  const args = process.argv.slice(2)
  const wait = args.includes('--wait')
  const shaIndex = args.indexOf('--sha')
  const timeoutIndex = args.indexOf('--timeout')
  const timeoutMinutes = timeoutIndex >= 0 ? Number(args[timeoutIndex + 1]) || 10 : 10

  let repo
  let sha
  try {
    repo = parseGitHubRepo(git('remote', 'get-url', 'origin'))
    sha = shaIndex >= 0 ? args[shaIndex + 1] : git('rev-parse', 'HEAD')
  } catch (error) {
    console.error(`git failed: ${error.message}`)
    process.exit(2)
  }
  if (!repo) {
    console.error('The "origin" remote is not a GitHub repository.')
    process.exit(2)
  }

  console.log(`Deployment for ${repo} @ ${sha.slice(0, 7)}`)
  const deadline = Date.now() + timeoutMinutes * 60_000
  let summary = { state: 'none', lines: [] }
  let printed = ''

  while (true) {
    try {
      summary = summarizeRuns(await fetchRuns(repo, sha))
    } catch (error) {
      console.error(error.message)
      process.exit(2)
    }
    const text = summary.lines.join(' | ') || 'no workflow runs yet'
    if (text !== printed) {
      console.log(`  ${text}`)
      printed = text
    }
    const settled = summary.state === 'success' || summary.state === 'failure'
    if (settled || !wait || Date.now() > deadline) break
    await new Promise((resolve) => setTimeout(resolve, POLL_SECONDS * 1000))
  }

  if (summary.state === 'success') {
    console.log('Deploy succeeded. Live pages:')
    await checkLiveSite(siteUrl())
    process.exit(0)
  }
  if (summary.state === 'failure') {
    console.error(`A workflow failed. Details: https://github.com/${repo}/actions`)
    process.exit(1)
  }
  console.log(wait ? 'Timed out waiting for the deploy.' : 'Deploy not finished yet.')
  console.log(`Follow it at https://github.com/${repo}/actions`)
  process.exit(2)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main()
}
