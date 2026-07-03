import { defineConfig } from 'vitepress'
import { cvParser } from './plugins/cvParser'

export default defineConfig({
  title: 'Minhaz Mahmood',
  description: 'PhD Candidate at UKM — Computational Electromagnetics & Perovskite Photovoltaics',
  lang: 'en-US',
  cleanUrls: true,
  lastUpdated: false,
  ignoreDeadLinks: true,

  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    ['meta', { name: 'theme-color', content: '#0d1117' }],
    ['meta', { name: 'author', content: 'Minhaz Mahmood' }],
    ['meta', { property: 'og:title', content: 'Minhaz Mahmood — Computational Electromagnetics & Perovskite Photovoltaics' }],
    ['meta', { property: 'og:description', content: 'PhD Candidate at Universiti Kebangsaan Malaysia (UKM). 10 publications · 67 citations · h-index 4.' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { href: 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap', rel: 'stylesheet' }],
  ],

  markdown: { math: true },

  vite: {
    plugins: [cvParser()],
  },

  themeConfig: {
    // Disabled — handled by custom Layout.vue
    nav: [],
    sidebar: false,
    socialLinks: [],
  },
})
