import fs from 'node:fs'
import path from 'node:path'

const rootDir = process.cwd()
const texPath = path.join(rootDir, 'CV_2026.tex')
const outPath = path.join(rootDir, 'site.data', 'cv.json')

function cleanText(input) {
  return input
    .replace(/%.*$/gm, ' ')
    .replace(/\\&/g, '&')
    .replace(/\\textsubscript\{([^}]*)\}/g, '$1')
    .replace(/\\textbf\{([^}]*)\}/g, '$1')
    .replace(/\\textit\{([^}]*)\}/g, '$1')
    .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, '$1')
    .replace(/\\fa[A-Za-z]+/g, '')
    .replace(/\\quad/g, ' ')
    .replace(/\\vspace\{[^}]*\}/g, ' ')
    .replace(/\\noindent/g, ' ')
    .replace(/\\color\{[^}]*\}/g, ' ')
    .replace(/\\ /g, ' ')
    .replace(/\\begin\{tabularx\}[\s\S]*?\n/g, '')
    .replace(/\\end\{tabularx\}/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\\\\/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractSections(tex) {
  const sections = {}
  const regex = /\\section\*\{([^}]*)\}([\s\S]*?)(?=\\section\*\{|\\end\{document\})/g
  let match

  while ((match = regex.exec(tex))) {
    sections[cleanText(match[1])] = match[2].trim()
  }

  return sections
}

function parseBullets(block) {
  const bullets = []
  const regex = /\\item\s+([\s\S]*?)(?=(?:\n\s*\\item|\n\s*\\end\{itemize\}))/g
  let match

  while ((match = regex.exec(block))) {
    bullets.push(cleanText(match[1]))
  }

  return bullets
}

function extractCommandGroups(source, count) {
  const groups = []
  let index = 0

  while (groups.length < count) {
    const braceStart = source.indexOf('{', index)
    if (braceStart === -1) break

    let depth = 0
    let braceEnd = -1

    for (let cursor = braceStart + 1; cursor < source.length; cursor += 1) {
      if (source[cursor] === '{') depth += 1
      if (source[cursor] === '}') {
        if (depth === 0) {
          braceEnd = cursor
          break
        }
        depth -= 1
      }
    }

    if (braceEnd === -1) break

    groups.push(source.slice(braceStart + 1, braceEnd))
    index = braceEnd + 1
  }

  return {
    groups,
    endIndex: index
  }
}

function parseResumeSubheadings(block) {
  return block
    .split(/\\resumeSubheading/)
    .slice(1)
    .map((entry) => {
      const { groups, endIndex } = extractCommandGroups(entry, 4)
      const bulletBlock = entry.slice(endIndex)

      return {
        organization: cleanText(groups[0] ?? ''),
        location: cleanText(groups[1] ?? ''),
        title: cleanText(groups[2] ?? ''),
        period: cleanText(groups[3] ?? ''),
        bullets: parseBullets(bulletBlock)
      }
    })
    .filter((item) => item.organization && item.title)
}

function parseEducation(block) {
  return parseResumeSubheadings(block).map((item) => ({
    institution: item.organization,
    location: item.location,
    degree: item.title,
    period: item.period,
    bullets: item.bullets
  }))
}

function parseSkills(block) {
  const skills = []
  const regex = /\\item\s+\\textbf\{([^:]+):\}\s*([\s\S]*?)(?=(?:\n\s*\\item|\n\s*\\end\{itemize\}))/g
  let match

  while ((match = regex.exec(block))) {
    skills.push({
      group: cleanText(match[1]),
      items: cleanText(match[2])
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    })
  }

  return skills
}

function parseProjects(block) {
  const grants = []
  const regex = /\\resumeProject\s*\{([^}]*)\}\{([^}]*)\}\s*\{([^}]*)\}/g
  let match

  while ((match = regex.exec(block))) {
    grants.push({
      title: cleanText(match[1]),
      period: cleanText(match[2]),
      role: cleanText(match[3])
    })
  }

  return grants
}

function extractBalancedContent(source, marker) {
  const markerIndex = source.indexOf(marker)

  if (markerIndex === -1) {
    return ''
  }

  let depth = 0
  let content = ''

  for (let index = markerIndex + marker.length; index < source.length; index += 1) {
    const character = source[index]

    if (character === '{') {
      depth += 1
      content += character
      continue
    }

    if (character === '}') {
      if (depth === 0) {
        return content
      }

      depth -= 1
      content += character
      continue
    }

    content += character
  }

  return content
}

function parsePublications(block) {
  return block
    .split(/\n\s*\\item\s+/)
    .slice(1)
    .map((entry) => {
      const publisherUrl = entry.match(/\\href\{([^}]*)\}/)?.[1] ?? ''
      const title = cleanText(extractBalancedContent(entry, '\\textbf{'))
      const venue = cleanText(entry.match(/\\textit\{([^}]*)\}/)?.[1] ?? '')
      const year = Number.parseInt(entry.match(/,\s*(\d{4})\./)?.[1] ?? '0', 10)

      return {
        title,
        venue,
        year,
        publisherUrl
      }
    })
    .filter((publication) => publication.title && publication.year)
}

function parseAwards(block) {
  return parseBullets(block)
}

function parsePersonalInfo(block) {
  const info = {}
  const regex = /\\textbf\{([^:]+):\}\s*([^&\\]+)(?:&|\\\\)/g
  let match

  while ((match = regex.exec(block))) {
    info[cleanText(match[1]).toLowerCase().replace(/\s+/g, '_')] = cleanText(match[2])
  }

  return info
}

function parseReferences(block) {
  const names = [...block.matchAll(/\\textbf\{([^}]*)\}/g)].map((match) => cleanText(match[1]))
  const emails = [...block.matchAll(/\\href\{mailto:([^}]*)\}\{[^}]*\}/g)].map((match) => cleanText(match[1]))
  const knownRoles = [
    'Professor',
    'Senior Lecturer & Research Fellow',
    'Professor'
  ]
  const knownAffiliations = [
    'Universiti Kebangsaan Malaysia (UKM)',
    'Universiti Kebangsaan Malaysia (UKM)',
    'Independent University, Bangladesh (IUB)'
  ]

  return names.map((name, index) => ({
    name,
    email: emails[index] ?? '',
    role: knownRoles[index] ?? '',
    affiliation: knownAffiliations[index] ?? ''
  })).filter((reference) => reference.email)
}

function parseHeader(tex) {
  const centerBlock = tex.match(/\\begin\{center\}([\s\S]*?)\\end\{center\}/)?.[1] ?? ''
  const name = cleanText(centerBlock.match(/\{\\Huge\s+\\bfseries\s+\\color\{primary\}\s*([^}]*)\}/)?.[1] ?? '')
  const email = centerBlock.match(/\\href\{mailto:([^}]*)\}\{[^}]*\}/)?.[1] ?? ''
  const linkedin = centerBlock.match(/LinkedIn\}\s*\\quad\|\\quad\s*\\faOrcid/) ? 'https://www.linkedin.com/in/minhaz-mahmood-a5a9a7171/' : ''
  const address = cleanText(centerBlock.match(/\\faHome\s+(.*?)\\quad\|\\quad/)?.[1] ?? '')
  const phone = cleanText(centerBlock.match(/\\faPhone\s+(.*?)\\quad\|\\quad/)?.[1] ?? '')
  const orcid = centerBlock.match(/\\href\{https:\/\/orcid\.org\/([^}]*)\}\{[^}]*\}/)?.[1] ?? ''

  return {
    name,
    email,
    phone,
    address,
    socials: {
      linkedin,
      orcid: orcid ? `https://orcid.org/${orcid}` : '',
      researchgate: 'https://www.researchgate.net/profile/Minhaz-Mahmood',
      scholar: 'https://scholar.google.com/citations?hl=en&user=yMHoydQAAAAJ'
    }
  }
}

const tex = fs.readFileSync(texPath, 'utf8')
const sections = extractSections(tex)
const grantsBlock = sections['Research Grants & Publications'] ?? ''
const publicationBlock = grantsBlock.match(/\\noindent\s+\\textbf\{Publications\}([\s\S]*)/)?.[1] ?? ''

const cv = {
  extractedAt: new Date().toISOString(),
  header: parseHeader(tex),
  professionalSummary: cleanText(sections['Professional Summary'] ?? ''),
  experience: parseResumeSubheadings(sections['Professional Experience'] ?? ''),
  education: parseEducation(sections['Education'] ?? ''),
  certifications: [
    {
      name: 'IELTS',
      detail: 'Score 7.5',
      year: 2020
    }
  ],
  skills: parseSkills(sections['Technical Skills & Expertise'] ?? ''),
  grants: parseProjects(grantsBlock),
  publications: parsePublications(publicationBlock),
  awards: parseAwards(sections['Awards & Honors'] ?? ''),
  personalInfo: parsePersonalInfo(sections['Personal Information'] ?? ''),
  references: parseReferences(sections['References'] ?? '')
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, JSON.stringify(cv, null, 2))

console.log(`Wrote ${path.relative(rootDir, outPath)}`)
