import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type HeadConfig } from 'vitepress'
import { siteData, staticFilesFor } from './plugins/siteData'
// @ts-ignore
import { loadPortfolioData } from '../lib/academic-data/build-site-data.mjs'
// @ts-ignore
import { buildJsonLd, buildRobotsTxt, buildSiteDescription, buildSiteTitle } from '../lib/academic-data/seo.mjs'

const rootDir = process.cwd()
const portfolioData = loadPortfolioData({ rootDir })
const { profile, publications } = portfolioData

// SITE_BASE lets GitHub project pages (https://<user>.github.io/<repo>/) build without code edits.
const base = (process.env.SITE_BASE || '/').replace(/^\/?/, '/').replace(/\/?$/, '/')
const siteUrl: string = process.env.SITE_URL?.replace(/\/+$/, '') || profile.site.url
const siteTitle = buildSiteTitle(profile)
const siteDescription = buildSiteDescription(profile, publications.summary)
const socialImage = siteUrl ? `${siteUrl}/og-image.png` : ''

// Only these four Markdown files are site pages. Every other .md in the repository
// (README, notes, audits) must never be published.
const SITE_PAGES = ['index.md', 'research.md', 'publications.md', 'cv.md']
const srcExclude = [
  ...fs.readdirSync(rootDir).filter((name) => name.endsWith('.md') && !SITE_PAGES.includes(name)),
  '**/node_modules/**',
  '.github/**',
  'assets/**',
  'data/**',
  'docs/**',
  'lib/**',
  'public/**',
  'scripts/**',
  'site.data/**',
  'tests/**',
]

const PAGE_META: Record<string, { title: string; description: string }> = {
  'index.md': { title: siteTitle, description: siteDescription },
  'research.md': {
    title: `Research | ${profile.name}`,
    description: `Research themes of ${profile.name}: ${profile.researchAreas.join(', ')}.`,
  },
  'publications.md': {
    title: `Publications | ${profile.name}`,
    description: `${publications.summary.journalCount} journal articles${publications.summary.preprintCount ? ` and ${publications.summary.preprintCount} preprints` : ''} by ${profile.name}, with DOIs, abstracts and BibTeX.`,
  },
  'cv.md': {
    title: `Curriculum Vitae | ${profile.name}`,
    description: `Curriculum vitae of ${profile.name}: research experience, education, publications and awards.`,
  },
}

const head: HeadConfig[] = [
  ['link', { rel: 'icon', href: `${base}favicon.svg`, type: 'image/svg+xml' }],
  ['meta', { name: 'theme-color', content: '#14161a', media: '(prefers-color-scheme: dark)' }],
  ['meta', { name: 'theme-color', content: '#fbfaf7', media: '(prefers-color-scheme: light)' }],
  ['meta', { name: 'color-scheme', content: 'light dark' }],
  ['meta', { name: 'author', content: profile.name }],
  ['meta', { property: 'og:type', content: 'profile' }],
  ['meta', { property: 'og:site_name', content: profile.name }],
  ['meta', { name: 'twitter:card', content: socialImage ? 'summary_large_image' : 'summary' }],
  ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
  ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
  [
    'link',
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap',
    },
  ],
  ['script', { type: 'application/ld+json' }, JSON.stringify(buildJsonLd(profile, publications.items, { siteUrl }))],
]
if (socialImage) head.push(['meta', { property: 'og:image', content: socialImage }])
if (process.env.GOOGLE_SITE_VERIFICATION) {
  head.push(['meta', { name: 'google-site-verification', content: process.env.GOOGLE_SITE_VERIFICATION }])
}

export default defineConfig({
  title: profile.name,
  titleTemplate: false,
  description: siteDescription,
  lang: 'en-GB',
  base,
  srcExclude,
  cleanUrls: true,
  lastUpdated: false,
  ignoreDeadLinks: false,
  head,
  sitemap: siteUrl ? { hostname: `${siteUrl}/` } : undefined,

  transformPageData(pageData) {
    const meta = PAGE_META[pageData.relativePath]
    if (!meta) return
    pageData.title = meta.title
    pageData.description = meta.description
  },

  transformHead({ pageData }) {
    const meta = PAGE_META[pageData.relativePath] ?? { title: siteTitle, description: siteDescription }
    const tags: HeadConfig[] = [
      ['meta', { property: 'og:title', content: meta.title }],
      ['meta', { property: 'og:description', content: meta.description }],
    ]
    if (siteUrl) {
      const route = pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
      const canonical = `${siteUrl}/${route}`
      tags.push(['link', { rel: 'canonical', href: canonical }], ['meta', { property: 'og:url', content: canonical }])
    }
    return tags
  },

  // Stable, shareable URLs for CV PDFs and the BibTeX file (e.g. /files/CV_2026.pdf).
  buildEnd(siteConfig) {
    const data = loadPortfolioData({ rootDir })
    for (const file of staticFilesFor(data, rootDir)) {
      const target = path.join(siteConfig.outDir, file.url)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      if (file.content !== undefined) fs.writeFileSync(target, file.content)
      else fs.copyFileSync(file.filePath!, target)
    }
    fs.writeFileSync(path.join(siteConfig.outDir, 'robots.txt'), buildRobotsTxt(siteUrl))
  },

  markdown: { math: true },

  vite: {
    plugins: [siteData()],
  },

  themeConfig: {
    nav: [],
    sidebar: false,
    socialLinks: [],
  },
})
