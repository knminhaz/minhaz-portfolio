import { defineConfig } from 'vitepress'
import { siteData } from './plugins/siteData'
// @ts-ignore
import { loadPortfolioData } from '../lib/academic-data/build-site-data.mjs'

const portfolioData = loadPortfolioData({ rootDir: process.cwd() })
const publicationSummary = portfolioData.publications.summary
const siteTitle = `${portfolioData.cv.header.name} | Computational Electromagnetics and Perovskite Photovoltaics`
const siteDescription = `PhD Candidate at Universiti Kebangsaan Malaysia (UKM). ${publicationSummary.total} publications | ${publicationSummary.totalCitations} citations | h-index ${publicationSummary.hIndex}.`

export default defineConfig({
  title: portfolioData.cv.header.name,
  description: siteDescription,
  lang: 'en-US',
  cleanUrls: true,
  lastUpdated: false,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['meta', { name: 'theme-color', content: '#0d1117', media: '(prefers-color-scheme: dark)' }],
    ['meta', { name: 'theme-color', content: '#f6f1e8', media: '(prefers-color-scheme: light)' }],
    ['meta', { name: 'color-scheme', content: 'dark light' }],
    ['meta', { name: 'author', content: portfolioData.cv.header.name }],
    ['meta', { property: 'og:title', content: siteTitle }],
    ['meta', { property: 'og:description', content: siteDescription }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { href: 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap', rel: 'stylesheet' }],
  ],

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
