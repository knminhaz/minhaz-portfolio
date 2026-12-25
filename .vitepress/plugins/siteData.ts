import * as fs from 'fs'
import * as path from 'path'
import type { Plugin, ViteDevServer } from 'vite'
// @ts-ignore
import { loadPortfolioData, resolvePortfolioPaths } from '../../lib/academic-data/build-site-data.mjs'
// @ts-ignore
import { buildBibliography } from '../../lib/academic-data/bibtex.mjs'
// @ts-ignore
import { OPTIONAL_SECTIONS } from '../../lib/academic-data/sections.mjs'

const VIRTUAL_MODULES = {
  'virtual:cv-data': (data: any) => data.cv,
  'virtual:publications-data': (data: any) => data.publications,
  'virtual:profile-data': (data: any) => ({ profile: data.profile, news: data.news }),
  'virtual:research-data': (data: any) => data.research,
  'virtual:sections-data': (data: any) => data.sections,
} as const

type VirtualId = keyof typeof VIRTUAL_MODULES

export function bibliographyFor(data: any) {
  return buildBibliography(data.publications.items, {
    header: `Publications of ${data.profile.name}\nGenerated from the portfolio data; verify against the publisher record before citing.`,
  }).text
}

/** Files served at stable URLs: /files/<cv>.pdf and /publications.bib (dev middleware + build output). */
export function staticFilesFor(data: any, rootDir: string) {
  const files: { url: string; filePath?: string; content?: string; type: string }[] = [
    { url: '/publications.bib', content: bibliographyFor(data), type: 'application/x-bibtex; charset=utf-8' },
  ]
  for (const document of data.profile.cvDocuments) {
    if (!document.available) continue
    files.push({ url: `/files/${document.fileName}`, filePath: path.join(rootDir, document.output), type: 'application/pdf' })
  }
  return files
}

export function siteData(): Plugin {
  const rootDir = process.cwd()
  const paths = resolvePortfolioPaths(rootDir)
  const resolved = (id: string) => `\0${id}`

  function invalidateVirtualModules(server: ViteDevServer) {
    for (const id of Object.keys(VIRTUAL_MODULES)) {
      const module = server.moduleGraph.getModuleById(resolved(id))
      if (module) server.moduleGraph.invalidateModule(module)
    }
    server.ws.send({ type: 'full-reload' })
  }

  return {
    name: 'vite-plugin-site-data',
    enforce: 'pre',
    resolveId(id) {
      if (id in VIRTUAL_MODULES) return resolved(id)
    },
    load(id) {
      const virtualId = (Object.keys(VIRTUAL_MODULES) as VirtualId[]).find((key) => resolved(key) === id)
      if (!virtualId) return
      const data = loadPortfolioData({ rootDir })
      return `export default ${JSON.stringify(VIRTUAL_MODULES[virtualId](data))}`
    },
    configureServer(server) {
      const watchedFiles = [
        paths.texPath,
        paths.overridesPath,
        paths.scholarPath,
        paths.profilePath,
        paths.newsPath,
        paths.researchPath,
        path.join(rootDir, 'data', 'journal-rankings.json'),
        ...Object.values(OPTIONAL_SECTIONS).map((spec: any) => path.join(rootDir, 'data', spec.file)),
      ].filter((filePath) => fs.existsSync(filePath))
      server.watcher.add(watchedFiles)
      server.watcher.on('change', (changedFilePath) => {
        const normalizedChange = path.resolve(changedFilePath)
        if (!watchedFiles.some((filePath) => path.resolve(filePath) === normalizedChange)) return
        invalidateVirtualModules(server)
      })

      server.middlewares.use((request, response, next) => {
        const base = server.config.base.replace(/\/$/, '')
        const url = (request.url ?? '').split('?')[0].replace(base, '') || '/'
        if (url !== '/publications.bib' && !url.startsWith('/files/')) return next()
        const file = staticFilesFor(loadPortfolioData({ rootDir }), rootDir).find((entry) => entry.url === url)
        if (!file) return next()
        response.setHeader('Content-Type', file.type)
        response.end(file.content ?? fs.readFileSync(file.filePath!))
      })
    },
  }
}
