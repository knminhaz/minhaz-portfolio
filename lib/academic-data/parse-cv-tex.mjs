const EMPTY_CV_DATA = {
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
  personalInfo: {},
  references: [],
}

function stripComments(value) {
  return value.replace(/(^|[^\\])%.*/gm, '$1')
}

export function normalizeTitle(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '')
    .toLowerCase()
}

export function slugify(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-')
    .toLowerCase()
}

export function cleanLatex(value) {
  return stripComments(value)
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\\$/g, '$')
    .replace(/\\_/g, '_')
    .replace(/\\#/g, '#')
    .replace(/\\quad/g, ' ')
    .replace(/\\,|\\;|\\:/g, ' ')
    .replace(/\\(?:textsubscript|textsuperscript|textbf|textit|emph)\{([^{}]*)\}/g, '$1')
    .replace(/\\href\{[^{}]*\}\{([^{}]*)\}/g, '$1')
    .replace(/\\color\{[^{}]*\}/g, ' ')
    .replace(/\\(?:small|Large|large|Huge|bfseries|RaggedRight|arraybackslash|noindent)\b/g, ' ')
    .replace(/\\(?:fa|begin|end)[A-Za-z*]*(?:\{[^{}]*\})?/g, ' ')
    .replace(/\\vspace\{[^{}]*\}/g, ' ')
    .replace(/\\item\b/g, ' ')
    .replace(/\\[A-Za-z]+\b/g, ' ')
    .replace(/[{}]/g, ' ')
    .replace(/\\\\/g, ' ')
    .replace(/--+/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getSection(tex, name) {
  const escapedName = escapeRegExp(name)
  const match = tex.match(new RegExp(`\\\\section\\*\\{${escapedName}\\}([\\s\\S]*?)(?=\\\\section\\*\\{|\\\\end\\{document\\})`))
  return match ? match[1] : ''
}

function readArg(text, position) {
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

function readNArgs(text, position, count) {
  const args = []

  for (let index = 0; index < count; index += 1) {
    const [arg, nextPosition] = readArg(text, position)
    args.push(arg)
    position = nextPosition
  }

  return [args, position]
}

function getEnvironmentBody(text, name, argCount = 0) {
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

function parseBullets(block) {
  const innerMatch = block.match(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/)
  if (!innerMatch) return []

  const bullets = []
  const bulletPattern = /\\item\s+([\s\S]+?)(?=\\item\s|\\end\{itemize\}|$)/g
  let match

  while ((match = bulletPattern.exec(innerMatch[1])) !== null) {
    const cleaned = cleanLatex(match[1])
    if (cleaned.length > 6) bullets.push(cleaned)
  }

  return bullets
}

function parseSubheadings(section) {
  const entries = []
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

function parseSkills(section) {
  const groups = []
  const pattern = /\\item\s+\\textbf\{([^{}]+):\}\s+([\s\S]+?)(?=\\item\s+\\textbf|\s*\\end\{itemize\}|$)/g
  let match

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

function parseProjects(section) {
  const grants = []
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

function parsePublications(section) {
  const publicationsBlock = section.match(/\\noindent\s+\\textbf\{Publications\}([\s\S]*)/)
  if (!publicationsBlock) return []

  const publications = []
  const pattern = /\\item\s+\\href\{([^}]+)\}\{\\textbf\{([\s\S]+?)\}\}\.\s*\\textit\{([^}]+)\},\s*(\d{4})\./g
  let match

  while ((match = pattern.exec(publicationsBlock[1])) !== null) {
    publications.push({
      title: cleanLatex(match[2]),
      venue: cleanLatex(match[3]),
      year: Number(match[4]),
      publisherUrl: match[1].trim(),
      key: normalizeTitle(cleanLatex(match[2])),
      slug: slugify(cleanLatex(match[2])),
    })
  }

  return publications
}

function parseAwards(section) {
  const awards = []
  // Accept both \textbf{Title}: text and \textbf{Title:} text.
  const pattern = /\\item\s+\\textbf\{([^}]+?):?\}:?\s*([\s\S]+?)(?=\\item\s+\\textbf|\s*\\end\{itemize\}|$)/g
  let match

  while ((match = pattern.exec(section)) !== null) {
    awards.push({
      title: cleanLatex(match[1]),
      description: cleanLatex(match[2]),
    })
  }

  return awards
}

function parsePersonalInfo(section) {
  const tableBody = getEnvironmentBody(section, 'tabularx', 2)
  if (!tableBody) return {}

  const personalInfo = {}
  const pattern = /\\textbf\{([^:]+):\}\s*([^&\\]+)(?:&|\\\\|$)/g
  let match

  while ((match = pattern.exec(tableBody)) !== null) {
    const key = cleanLatex(match[1]).toLowerCase().replace(/\s+/g, '_')
    personalInfo[key] = cleanLatex(match[2])
  }

  return personalInfo
}

function parseReferences(section) {
  const tableBody = getEnvironmentBody(section, 'tabularx', 2)
  if (!tableBody) return []

  const refs = []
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

function parseHeader(tex) {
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

  const links = []
  const linkPattern = /\\fa(Linkedin|Orcid|Researchgate|GraduationCap)\s*(?:\\\s*)*\\href\{([^}]+)\}\{([^}]*)\}/gi
  const labelMap = {
    falinkedin: 'LinkedIn',
    faorcid: 'ORCID',
    faresearchgate: 'ResearchGate',
    fagraduationcap: 'Google Scholar',
  }
  let match

  while ((match = linkPattern.exec(headerBlock)) !== null) {
    links.push({
      label: labelMap[`fa${match[1]}`.toLowerCase()] ?? match[1],
      url: match[2],
    })
  }

  return { name: cleanLatex(name), address, phone, email, links }
}

export function parseCvTex(tex) {
  const summary = cleanLatex(tex.match(/\\noindent\s+\\color\{darkgray\}\s*([\s\S]*?)\\color\{black\}/)?.[1] ?? '')
  const certificationsLine = tex.match(/\\textbf\{Certifications:\}\s+([^\n\\]+)/)?.[1] ?? ''
  const grantsAndPublications = getSection(tex, 'Research Grants \\& Publications')

  return {
    header: parseHeader(tex),
    summary,
    experience: parseSubheadings(getSection(tex, 'Professional Experience')),
    education: parseSubheadings(getSection(tex, 'Education')).map((entry) => ({
      institution: entry.org,
      location: entry.location,
      degree: entry.role,
      date: entry.date,
    })),
    certifications: certificationsLine ? [cleanLatex(certificationsLine)] : [],
    skills: parseSkills(getSection(tex, 'Technical Skills \\& Expertise')),
    grants: parseProjects(grantsAndPublications),
    publications: parsePublications(grantsAndPublications),
    awards: parseAwards(getSection(tex, 'Awards \\& Honors')),
    personalInfo: parsePersonalInfo(getSection(tex, 'Personal Information')),
    references: parseReferences(getSection(tex, 'References')),
  }
}

export function getEmptyCvData() {
  return JSON.parse(JSON.stringify(EMPTY_CV_DATA))
}
