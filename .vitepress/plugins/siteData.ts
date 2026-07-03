import * as fs from 'fs'
import * as path from 'path'
import type { Plugin, ViteDevServer } from 'vite'
// @ts-ignore
import { loadPortfolioData, resolvePortfolioPaths } from '../../lib/academic-data/build-site-data.mjs'

export function siteData(): Plugin {
  const virtualCvModuleId = 'virtual:cv-data'
  const virtualPublicationsModuleId = 'virtual:publications-data'
  const resolvedCvModuleId = `\0${virtualCvModuleId}`
  const resolvedPublicationsModuleId = `\0${virtualPublicationsModuleId}`
  const rootDir = process.cwd()
  const paths = resolvePortfolioPaths(rootDir)
  const fileName = path.basename(paths.texPath)

  function readPortfolioData() {
    return loadPortfolioData({ rootDir })
  }

  function invalidateVirtualModules(server: ViteDevServer) {
    const cvModule = server.moduleGraph.getModuleById(resolvedCvModuleId)
    const publicationsModule = server.moduleGraph.getModuleById(resolvedPublicationsModuleId)

    if (cvModule) server.moduleGraph.invalidateModule(cvModule)
    if (publicationsModule) server.moduleGraph.invalidateModule(publicationsModule)
    server.ws.send({ type: 'full-reload' })
  }

  return {
    name: 'vite-plugin-site-data',
    enforce: 'pre',
    resolveId(id) {
      if (id === virtualCvModuleId) return resolvedCvModuleId
      if (id === virtualPublicationsModuleId) return resolvedPublicationsModuleId
    },
    load(id) {
      const portfolioData = readPortfolioData()

      if (id === resolvedCvModuleId) {
        return `export default ${JSON.stringify(portfolioData.cv)}`
      }

      if (id === resolvedPublicationsModuleId) {
        return `export default ${JSON.stringify(portfolioData.publications)}`
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const requestPath = request.url?.split('?')[0]
        if (requestPath !== `/${fileName}`) return next()

        response.setHeader('Content-Type', 'application/x-tex; charset=utf-8')
        response.end(fs.readFileSync(paths.texPath, 'utf-8'))
      })

      const watchedFiles = [paths.texPath, paths.overridesPath, paths.scholarPath].filter((filePath) => fs.existsSync(filePath))
      server.watcher.add(watchedFiles)
      server.watcher.on('change', (changedFilePath) => {
        const normalizedChange = path.resolve(changedFilePath)
        if (!watchedFiles.some((filePath) => path.resolve(filePath) === normalizedChange)) return
        invalidateVirtualModules(server)
      })
    },
    generateBundle() {
      if (!fs.existsSync(paths.texPath)) return

      this.emitFile({
        type: 'asset',
        fileName,
        source: fs.readFileSync(paths.texPath, 'utf-8'),
      })
    },
  }
}
