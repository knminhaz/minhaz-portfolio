import * as fs from 'fs'
import * as path from 'path'
import type { Plugin } from 'vite'

export interface CVEntry {
  org: string
  location: string
  role: string
  date: string
  bullets: string[]
}

export interface CVEducation {
  institution: string
  location: string
  degree: string
  date: string
}

export interface CVSkillGroup {
  category: string
  items: string[]
}

export interface CVGrant {
  title: string
  date: string
  role: string
}

export interface CVPublication {
  title: string
  venue: string
  year: number
  url: string
}

export interface CVAward {
  title: string
  description: string
}

export interface CVReference {
  name: string
  role: string
  dept: string
  institution: string
  email: string
}

export interface CVData {
  header: {
    name: string
    address: string
    phone: string
    email: string
    links: { label: string; url: string }[]
  }
  summary: string
  experience: CVEntry[]
  education: CVEducation[]
  certifications: string[]
  skills: CVSkillGroup[]
  grants: CVGrant[]
  publications: CVPublication[]
  awards: CVAward[]
  references: CVReference[]
}

const EMPTY_CV_DATA: CVData = {
  header: {
    name: 'Minhaz Mahmood',
    address: '',
    phone: '',
    email: 'p129271@siswa.ukm.edu.my',
    links: [],
  },
  summary: '',
  experience: [],
  education: [],
  certifications: [],
  skills: [],
  grants: [],
  publications: [],
  awards: [],
  references: [],
}

function cleanLatex(value: string) {
  return value
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\\$/g, '$')
    .replace(/\\_/g, '_')
    .replace(/\\#/g, '#')
    .replace(/\\textsubscript\{([^}]*)\}/g, '$1')
    .replace(/\\textsuperscript\{([^}]*)\}/g, '$1')
    .replace(/\\textbf\{([^}]*)\}/g, '$1')
    .replace(/\\textit\{([^}]*)\}/g, '$1')
    .replace(/\\small\s*/g, '')
    .replace(/\\RaggedRight\s*/g, '')
    .replace(/\\color\{[^}]*\}\s*/g, '')
    .replace(/\\href\{[^}]+\}\{([^}]+)\}/g, '$1')
    .replace(/\\(?:fa|begin|end)[a-zA-Z*]*(?:\{[^}]*\})?/g, '')
    .replace(/\\[a-zA-Z]+\{[^}]*\}/g, '')
    .replace(/\\[a-zA-Z]+\b/g, '')
    .replace(/[{}]/g, '')
    .replace(/--+/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getSection(tex: string, name: string) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = tex.match(new RegExp(`\\\\section\\*\\{${escapedName}\\}([\\s\\S]*?)(?=\\\\section\\*\\{|\\\\end\\{document\\})`))
  return match ? match[1] : ''
}

function getEnvironmentBody(text: string, name: string, argCount = 0) {
  const marker = `\\begin{${name}}`
  const start = text.indexOf(marker)
  if (start === -1) return ''

  let cursor = start + marker.length
  if (argCount > 0) {
    ;[, cursor] = readNArgs(text, cursor, argCount)
  }

  const end = text.indexOf(`\\end{${name}}`, cursor)
  if (end === -1) return ''

  return text.slice(cursor, end)
}

function readArg(text: string, position: number): [string, number] {
  while (position < text.length && text[position] !== '{') position += 1
  position += 1

  let depth = 1
  let output = ''

  while (position < text.length && depth > 0) {
    if (text[position] === '{') depth += 1
    else if (text[position] === '}') depth -= 1

    if (depth > 0) output += text[position]
    position += 1
  }

  return [output.trim(), position]
}

function readNArgs(text: string, position: number, count: number): [string[], number] {
  const args: string[] = []

  for (let index = 0; index < count; index += 1) {
    const [arg, nextPosition] = readArg(text, position)
    args.push(arg)
    position = nextPosition
  }

  return [args, position]
}

function parseBullets(block: string) {
  const innerMatch = block.match(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/)
  if (!innerMatch) return []

  const bullets: string[] = []
  const bulletPattern = /\\item\s+([\s\S]+?)(?=\\item\s|\\end\{itemize\}|$)/g
  let match: RegExpExecArray | null

  while ((match = bulletPattern.exec(innerMatch[1])) !== null) {
    const cleaned = cleanLatex(match[1])
    if (cleaned.length > 8) bullets.push(cleaned)
  }

  return bullets
}

function parseExperience(section: string): CVEntry[] {
  const entries: CVEntry[] = []
  const marker = '\\resumeSubheading'
  let cursor = 0

  while (cursor < section.length) {
    const markerIndex = section.indexOf(marker, cursor)
    if (markerIndex === -1) break

    const [args, afterArgs] = readNArgs(section, markerIndex + marker.length, 4)
    const nextMarker = section.indexOf(marker, afterArgs)
    const block = nextMarker === -1 ? section.slice(afterArgs) : section.slice(afterArgs, nextMarker)

    entries.push({
      org: cleanLatex(args[0]),
      location: cleanLatex(args[1]),
      role: cleanLatex(args[2]),
      date: cleanLatex(args[3]),
      bullets: parseBullets(block),
    })

    cursor = afterArgs
  }

  return entries
}

function parseEducation(section: string): CVEducation[] {
  const entries: CVEducation[] = []
  const marker = '\\resumeSubheading'
  let cursor = 0

  while (cursor < section.length) {
    const markerIndex = section.indexOf(marker, cursor)
    if (markerIndex === -1) break

    const [args, afterArgs] = readNArgs(section, markerIndex + marker.length, 4)
    entries.push({
      institution: cleanLatex(args[0]),
      location: cleanLatex(args[1]),
      degree: cleanLatex(args[2]),
      date: cleanLatex(args[3]),
    })

    cursor = afterArgs
  }

  return entries
}

function parseSkills(section: string): CVSkillGroup[] {
  const groups: CVSkillGroup[] = []
  const pattern = /\\item\s+\\textbf\{([^}]+):\}\s+([\s\S]+?)(?=\\item\s+\\textbf|\s*\\end\{itemize\}|$)/g
  let match: RegExpExecArray | null

  while ((match = pattern.exec(section)) !== null) {
    const category = cleanLatex(match[1])
    const items = match[2]
      .split(',')
      .map((item) => cleanLatex(item))
      .filter((item) => item.length > 1)

    if (category && items.length) groups.push({ category, items })
  }

  return groups
}

function parseGrants(section: string): CVGrant[] {
  const grants: CVGrant[] = []
  const marker = '\\resumeProject'
  let cursor = 0

  while (cursor < section.length) {
    const markerIndex = section.indexOf(marker, cursor)
    if (markerIndex === -1) break

    const [args, afterArgs] = readNArgs(section, markerIndex + marker.length, 3)
    grants.push({
      title: cleanLatex(args[0]),
      date: cleanLatex(args[1]),
      role: cleanLatex(args[2]),
    })

    cursor = afterArgs
  }

  return grants
}

function parsePublications(section: string): CVPublication[] {
  const publicationsBlock = section.match(/\\noindent\s+\\textbf\{Publications\}([\s\S]*)/)
  if (!publicationsBlock) return []

  const publications: CVPublication[] = []
  const pattern = /\\item\s+\\href\{([^}]+)\}\{\\textbf\{([^}]+)\}\}\.\s*\\textit\{([^}]+)\},\s*(\d{4})\./g
  let match: RegExpExecArray | null

  while ((match = pattern.exec(publicationsBlock[1])) !== null) {
    publications.push({
      url: match[1].trim(),
      title: cleanLatex(match[2]),
      venue: cleanLatex(match[3]),
      year: Number(match[4]),
    })
  }

  return publications
}

function parseAwards(section: string): CVAward[] {
  const awards: CVAward[] = []
  const pattern = /\\item\s+\\textbf\{([^}]+)\}:\s*([\s\S]+?)(?=\\item\s+\\textbf|\s*\\end\{itemize\}|$)/g
  let match: RegExpExecArray | null

  while ((match = pattern.exec(section)) !== null) {
    awards.push({
      title: cleanLatex(match[1]),
      description: cleanLatex(match[2]),
    })
  }

  return awards
}

function parseReferences(section: string): CVReference[] {
  const tableBody = getEnvironmentBody(section, 'tabularx', 2)
  if (!tableBody) return []

  const refs: CVReference[] = []
  const rows = tableBody
    .replace(/^\s*\\noindent\s*/g, '')
    .split(/\\\\(?:\[[^\]]+\])?\s*/g)
    .map((line) => line.trim())
    .filter(Boolean)

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 5) {
    const blockRows = rows
      .slice(rowIndex, rowIndex + 5)
      .map((line) => line.split(/(?<!\\)&/).map((cell) => cleanLatex(cell.trim())))

    const columnCount = Math.max(...blockRows.map((row) => row.length), 0)

    for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
      const name = blockRows[0]?.[columnIndex] ?? ''
      const role = blockRows[1]?.[columnIndex] ?? ''
      const dept = blockRows[2]?.[columnIndex] ?? ''
      const institution = blockRows[3]?.[columnIndex] ?? ''
      const email = blockRows[4]?.[columnIndex] ?? ''

      if (name && email.includes('@')) {
        refs.push({ name, role, dept, institution, email })
      }
    }
  }

  return refs
}

function parseHeader(tex: string): CVData['header'] {
  const headerBlock = getEnvironmentBody(tex, 'center')
  const name =
    headerBlock.match(/\{\\Huge\s+\\bfseries\s+\\color\{primary\}\s+([^}]+)\}/)?.[1]?.trim() ??
    EMPTY_CV_DATA.header.name
  const address = cleanLatex(
    headerBlock.match(/\\faHome\s*(?:\\\s*)*([\s\S]*?)(?=\\quad\|\\quad|\\\\|$)/)?.[1] ?? ''
  )
  const phone = cleanLatex(
    headerBlock.match(/\\faPhone\s*(?:\\\s*)*([\s\S]*?)(?=\\quad\|\\quad|\\\\|$)/)?.[1] ?? ''
  )
  const email = headerBlock.match(/\\href\{mailto:([^}]+)\}/)?.[1] ?? EMPTY_CV_DATA.header.email

  const links: { label: string; url: string }[] = []
  const linkPattern = /\\fa(Linkedin|Orcid|Researchgate|GraduationCap)\s*(?:\\\s*)*\\href\{([^}]+)\}\{([^}]*)\}/gi
  const labelMap: Record<string, string> = {
    falinkedin: 'LinkedIn',
    faorcid: 'ORCID',
    faresearchgate: 'ResearchGate',
    fagraduationcap: 'Google Scholar',
  }
  let match: RegExpExecArray | null

  while ((match = linkPattern.exec(tex)) !== null) {
    links.push({
      label: labelMap[`fa${match[1]}`.toLowerCase()] ?? match[1],
      url: match[2],
    })
  }

  return { name, address, phone, email, links }
}

function parseCVTeX(tex: string): CVData {
  const summary = cleanLatex(tex.match(/\\noindent\s+\\color\{darkgray\}\s*([\s\S]*?)\\color\{black\}/)?.[1] ?? '')
  const certificationsLine = tex.match(/\\textbf\{Certifications:\}\s+([^\n\\]+)/)?.[1] ?? ''

  const grantsAndPublications = getSection(tex, 'Research Grants \\& Publications')

  return {
    header: parseHeader(tex),
    summary,
    experience: parseExperience(getSection(tex, 'Professional Experience')),
    education: parseEducation(getSection(tex, 'Education')),
    certifications: certificationsLine ? [cleanLatex(certificationsLine)] : [],
    skills: parseSkills(getSection(tex, 'Technical Skills \\& Expertise')),
    grants: parseGrants(grantsAndPublications),
    publications: parsePublications(grantsAndPublications),
    awards: parseAwards(getSection(tex, 'Awards \\& Honors')),
    references: parseReferences(getSection(tex, 'References')),
  }
}

export function cvParser(texPath?: string): Plugin {
  const virtualModuleId = 'virtual:cv-data'
  const resolvedVirtualModuleId = `\0${virtualModuleId}`
  const filePath = texPath ?? path.resolve(process.cwd(), 'CV_2026.tex')
  const fileName = path.basename(filePath)

  return {
    name: 'vite-plugin-cv-parser',
    enforce: 'pre',
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return

      try {
        const tex = fs.readFileSync(filePath, 'utf-8')
        return `export default ${JSON.stringify(parseCVTeX(tex))}`
      } catch (error) {
        console.warn('[cv-parser] Could not read', filePath, error)
        return `export default ${JSON.stringify(EMPTY_CV_DATA)}`
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const requestPath = request.url?.split('?')[0]
        if (requestPath !== `/${fileName}`) return next()

        response.setHeader('Content-Type', 'application/x-tex; charset=utf-8')
        response.end(fs.readFileSync(filePath, 'utf-8'))
      })

      if (!fs.existsSync(filePath)) return

      server.watcher.add(filePath)
      server.watcher.on('change', (changedFilePath) => {
        if (path.resolve(changedFilePath) !== filePath) return

        const module = server.moduleGraph.getModuleById(resolvedVirtualModuleId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      })
    },
    generateBundle() {
      if (!fs.existsSync(filePath)) return

      this.emitFile({
        type: 'asset',
        fileName,
        source: fs.readFileSync(filePath, 'utf-8'),
      })
    },
  }
}
