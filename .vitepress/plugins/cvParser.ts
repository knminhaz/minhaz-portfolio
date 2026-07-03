import type { Plugin } from 'vite'
import * as fs from 'fs'
import * as path from 'path'

// ── Exported types (import in Vue components) ───────────────────────────────
export interface CVEntry {
  org: string; location: string; role: string; date: string; bullets: string[]
}
export interface CVEducation {
  institution: string; location: string; degree: string; date: string
}
export interface CVSkillGroup { category: string; items: string[] }
export interface CVGrant { title: string; date: string; role: string }
export interface CVPublication { title: string; venue: string; year: number; url: string }
export interface CVAward { title: string; description: string }
export interface CVReference { name: string; role: string; dept: string; institution: string; email: string }
export interface CVData {
  header: { name: string; address: string; phone: string; email: string; links: { label: string; url: string }[] }
  summary: string
  experience: CVEntry[]
  education: CVEducation[]
  certifications: string[]
  skills: CVSkillGroup[]
  grants: CVGrant[]
  awards: CVAward[]
  references: CVReference[]
}

// ── LaTeX cleanup ───────────────────────────────────────────────────────────
const SUBS: Record<string, string> = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','-':'₋','+':'₊','x':'ₓ' }

function cleanLatex(s: string): string {
  return s
    .replace(/\\&/g, '&').replace(/\\%/g, '%').replace(/\\\$/g, '$')
    .replace(/\\_/g, '_').replace(/\\#/g, '#')
    .replace(/\\textsubscript\{([^}]*)\}/g, (_,c)=>c.split('').map((x:string)=>SUBS[x]??x).join(''))
    .replace(/\\textsuperscript\{([^}]*)\}/g, '$1')
    .replace(/\\textbf\{([^}]*)\}/g, '$1')
    .replace(/\\textit\{([^}]*)\}/g, '$1')
    .replace(/\\small\s*/g, '').replace(/\\RaggedRight\s*/g, '')
    .replace(/\\color\{[^}]*\}\s*/g, '')
    .replace(/\\href\{[^}]+\}\{([^}]+)\}/g, '$1')
    .replace(/\\[a-zA-Z]+\{[^}]*\}/g, '').replace(/\\[a-zA-Z]+\b/g, '')
    .replace(/[{}]/g, '').replace(/--+/g, '–').replace(/\s+/g, ' ').trim()
}

// Extracts text between \section*{name} and next \section* or \end{document}
function getSection(tex: string, name: string): string {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = tex.match(new RegExp(`\\\\section\\*\\{${esc}\\}([\\s\\S]*?)(?=\\\\section\\*\\{|\\\\end\\{document\\})`))
  return m ? m[1] : ''
}

// Reads one {arg} starting at pos, returns [content, nextPos]
function readArg(s: string, pos: number): [string, number] {
  while (pos < s.length && s[pos] !== '{') pos++
  pos++ // skip '{'
  let depth = 1, out = ''
  while (pos < s.length && depth > 0) {
    if (s[pos] === '{') depth++
    else if (s[pos] === '}') depth--
    if (depth > 0) out += s[pos]
    pos++
  }
  return [out.trim(), pos]
}

function readNArgs(s: string, pos: number, n: number): [string[], number] {
  const args: string[] = []
  for (let i = 0; i < n; i++) { const [a, p] = readArg(s, pos); args.push(a); pos = p }
  return [args, pos]
}

// Parses bullets inside an \begin{itemize}...\end{itemize} block
function parseBullets(block: string): string[] {
  const innerMatch = block.match(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/)
  if (!innerMatch) return []
  const inner = innerMatch[1]
  const bullets: string[] = []
  const re = /\\item\s+([\s\S]+?)(?=\\item\s|\\end\{itemize\}|$)/g
  let m
  while ((m = re.exec(inner)) !== null) {
    const t = cleanLatex(m[1])
    if (t.length > 8) bullets.push(t)
  }
  return bullets
}

// ── Section parsers ─────────────────────────────────────────────────────────
function parseExperience(sec: string): CVEntry[] {
  const entries: CVEntry[] = []
  const MARKER = '\\resumeSubheading'
  let i = 0
  while (i < sec.length) {
    const idx = sec.indexOf(MARKER, i)
    if (idx === -1) break
    const [args, afterArgs] = readNArgs(sec, idx + MARKER.length, 4)
    const next = sec.indexOf(MARKER, afterArgs)
    const block = next === -1 ? sec.slice(afterArgs) : sec.slice(afterArgs, next)
    entries.push({ org: cleanLatex(args[0]), location: cleanLatex(args[1]), role: cleanLatex(args[2]), date: cleanLatex(args[3]), bullets: parseBullets(block) })
    i = afterArgs
  }
  return entries
}

function parseEducation(sec: string): CVEducation[] {
  const eds: CVEducation[] = []
  const MARKER = '\\resumeSubheading'
  let i = 0
  while (i < sec.length) {
    const idx = sec.indexOf(MARKER, i)
    if (idx === -1) break
    const [args, afterArgs] = readNArgs(sec, idx + MARKER.length, 4)
    eds.push({ institution: cleanLatex(args[0]), location: cleanLatex(args[1]), degree: cleanLatex(args[2]), date: cleanLatex(args[3]) })
    i = afterArgs
  }
  return eds
}

function parseSkills(sec: string): CVSkillGroup[] {
  const groups: CVSkillGroup[] = []
  const re = /\\item\s+\\textbf\{([^}]+):\}\s+([\s\S]+?)(?=\\item\s+\\textbf|\s*\\end\{itemize\}|$)/g
  let m
  while ((m = re.exec(sec)) !== null) {
    const cat = cleanLatex(m[1])
    const items = m[2].split(',').map((s: string) => cleanLatex(s)).filter((s: string) => s.length > 1)
    if (cat && items.length) groups.push({ category: cat, items })
  }
  return groups
}

function parseGrants(sec: string): CVGrant[] {
  const grants: CVGrant[] = []
  const MARKER = '\\resumeProject'
  let i = 0
  while (i < sec.length) {
    const idx = sec.indexOf(MARKER, i)
    if (idx === -1) break
    const [args, afterArgs] = readNArgs(sec, idx + MARKER.length, 3)
    grants.push({ title: cleanLatex(args[0]), date: cleanLatex(args[1]), role: cleanLatex(args[2]) })
    i = afterArgs
  }
  return grants
}

function parseAwards(sec: string): CVAward[] {
  const awards: CVAward[] = []
  const re = /\\item\s+\\textbf\{([^}]+)\}:\s*([\s\S]+?)(?=\\item\s+\\textbf|\s*\\end\{itemize\}|$)/g
  let m
  while ((m = re.exec(sec)) !== null) {
    awards.push({ title: cleanLatex(m[1]), description: cleanLatex(m[2]) })
  }
  return awards
}

const FALLBACK_REFS: CVReference[] = [
  { name:'Prof. Dr. Mohammad Tariqul Islam', role:'Professor', dept:'Dept. of Electrical, Electronic & Systems Engineering', institution:'Universiti Kebangsaan Malaysia (UKM)', email:'tariqul@ukm.edu.my' },
  { name:'Dr. Md Khan Sobayel Bin Rafiq',   role:'Senior Lecturer & Research Fellow', dept:'Solar Energy Research Institute', institution:'Universiti Kebangsaan Malaysia (UKM)', email:'sobayel@ukm.edu.my' },
  { name:'Prof. Dr. Feroz Ahmed',            role:'Professor', dept:'Dept. of Electrical and Electronic Engineering', institution:'Independent University, Bangladesh (IUB)', email:'fahmed@iub.edu.bd' },
]

function refQualityOk(refs: CVReference[]): boolean {
  // Reject if any field contains a raw tabular & separator or is empty
  return refs.length > 0 && refs.every(r =>
    r.name.length > 3 &&
    !r.role.includes(' & ') &&   // raw tabular separator leaked through
    !r.dept.includes(' & ') &&
    r.email.includes('@')
  )
}

function parseReferences(sec: string): CVReference[] {
  const refs: CVReference[] = []

  // tabularx rows are separated by \\[4mm] — split into row groups
  const blocks = sec.split(/\\\\\s*\[4mm\]/)

  for (const blk of blocks) {
    // Collect the two name columns: \textbf{Name1} ... \textbf{Name2}
    const names = [...blk.matchAll(/\\textbf\{([^}]+)\}/g)].map(m => cleanLatex(m[1]))
    const emails = [...blk.matchAll(/\\href\{mailto:([^}]+)\}/g)].map(m => m[1].trim())
    if (!names.length || !emails.length) continue

    // Split each row-line on the tabular column separator &
    // Lines are delimited by \\ (not followed by [)
    const rows: [string, string][] = []
    const rowRe = /\\\\(?!\[)([\s\S]*?)(?=\\\\(?!\[)|$)/g
    let rm
    while ((rm = rowRe.exec(blk)) !== null) {
      const raw = rm[1]
      const cols = raw.split(/(?<!\\)&/).map(c => cleanLatex(c))
      if (cols.length >= 2) rows.push([cols[0], cols[1]])
      else if (cols.length === 1 && cols[0]) rows.push([cols[0], ''])
    }

    // rows[0] = role, rows[1] = dept, rows[2] = institution for each column
    const col = (colIdx: 0 | 1, rowIdx: number) => rows[rowIdx]?.[colIdx] ?? ''

    if (names[0] && emails[0]) {
      refs.push({ name: names[0], role: col(0, 0), dept: col(0, 1), institution: col(0, 2), email: emails[0] })
    }
    if (names[1] && emails[1]) {
      refs.push({ name: names[1], role: col(1, 0), dept: col(1, 1), institution: col(1, 2), email: emails[1] })
    }
  }

  return refQualityOk(refs) ? refs : FALLBACK_REFS
}

// ── Main parser ─────────────────────────────────────────────────────────────
function parseCVTeX(tex: string): CVData {
  const nameM = tex.match(/\\bfseries\s+\\color\{primary\}\s+([^\}\\]+)/)
  const emailM = tex.match(/\\href\{mailto:([^}]+)\}/)
  const summaryM = tex.match(/\\noindent\s+\\color\{darkgray\}\s*([\s\S]*?)\\color\{black\}/)

  const links: { label: string; url: string }[] = []
  const linkRe = /\\fa(Linkedin|Orcid|Researchgate|GraduationCap)\s+\\href\{([^}]+)\}\{[^}]+\}/gi
  const labelMap: Record<string, string> = { falinkedin:'LinkedIn', faorcid:'ORCID', faresearchgate:'ResearchGate', fagraduationcap:'Google Scholar' }
  let lm
  while ((lm = linkRe.exec(tex)) !== null) {
    links.push({ label: labelMap[('fa'+lm[1]).toLowerCase()] ?? lm[1], url: lm[2] })
  }

  const certM = tex.match(/\\textbf\{Certifications:\}\s+([^\n\\]+)/)
  
  return {
    header: {
      name:    nameM ? nameM[1].trim() : 'Minhaz Mahmood',
      address: 'Residensi Zamrud, Seminyih, Selangor-43500',
      phone:   '+(60) 14-682-2820',
      email:   emailM ? emailM[1] : 'p129271@siswa.ukm.edu.my',
      links,
    },
    summary: summaryM ? cleanLatex(summaryM[1]) : '',
    experience:     parseExperience(getSection(tex, 'Professional Experience')),
    education:      parseEducation(getSection(tex, 'Education')),
    certifications: certM ? [cleanLatex(certM[1])] : ['IELTS (Score: 7.5, 2020)'],
    skills:         parseSkills(getSection(tex, 'Technical Skills \\& Expertise')),
    grants:         parseGrants(getSection(tex, 'Research Grants \\& Publications')),
    awards:         parseAwards(getSection(tex, 'Awards \\& Honors')),
    references:     parseReferences(getSection(tex, 'References')),
  }
}

// ── Vite plugin ─────────────────────────────────────────────────────────────
export function cvParser(texPath?: string): Plugin {
  const VIRTUAL = 'virtual:cv-data'
  const RESOLVED = '\0' + VIRTUAL
  const filePath = texPath ?? path.resolve(process.cwd(), 'CV_2026.tex')

  return {
    name: 'vite-plugin-cv-parser',
    enforce: 'pre',
    resolveId(id) { if (id === VIRTUAL) return RESOLVED },
    load(id) {
      if (id !== RESOLVED) return
      try {
        const tex = fs.readFileSync(filePath, 'utf-8')
        const data = parseCVTeX(tex)
        return `export default ${JSON.stringify(data)}`
      } catch (e) {
        console.warn('[cv-parser] Could not read', filePath, e)
        return `export default ${JSON.stringify({ header:{ name:'Minhaz Mahmood',address:'',phone:'',email:'p129271@siswa.ukm.edu.my',links:[] }, summary:'',experience:[],education:[],certifications:[],skills:[],grants:[],awards:[],references:[] })}`
      }
    },
    configureServer(server) {
      if (fs.existsSync(filePath)) {
        server.watcher.add(filePath)
        server.watcher.on('change', (f) => {
          if (path.resolve(f) === filePath) {
            const mod = server.moduleGraph.getModuleById(RESOLVED)
            if (mod) server.moduleGraph.invalidateModule(mod)
            server.ws.send({ type: 'full-reload' })
          }
        })
      }
    },
  }
}
