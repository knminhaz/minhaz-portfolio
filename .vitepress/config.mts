import { defineConfig } from 'vitepress'
import { cvParser } from './plugins/cvParser'

export default defineConfig({
  title: 'Minhaz Mahmood',
  description: 'PhD Candidate at UKM | Computational Electromagnetics and Perovskite Photovoltaics',
  lang: 'en-US',
  cleanUrls: true,
  lastUpdated: false,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['meta', { name: 'theme-color', content: '#0d1117' }],
    ['meta', { name: 'author', content: 'Minhaz Mahmood' }],
    ['meta', { property: 'og:title', content: 'Minhaz Mahmood | Computational Electromagnetics and Perovskite Photovoltaics' }],
    ['meta', { property: 'og:description', content: 'PhD Candidate at Universiti Kebangsaan Malaysia (UKM). 9 publications | 67 citations | h-index 4.' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { href: 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap', rel: 'stylesheet' }],
  ],

  markdown: { math: true },

  vite: {
    plugins: [cvParser()],
  },

  themeConfig: {
    nav: [],
    sidebar: false,
    socialLinks: [],
  },
})
