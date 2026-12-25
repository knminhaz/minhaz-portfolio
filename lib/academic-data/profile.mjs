// Profile, news and authorship helpers.
// data/profile.json is the single place to change career stage, headline,
// contact details, privacy choices and downloadable CV documents.

export const CAREER_STAGES = ['phd-candidate', 'phd-graduate', 'postdoc']
const NEWS_DATE_PATTERN = /^\d{4}(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const DEFAULT_PROFILE = {
  careerStage: 'phd-candidate',
  roles: {
    'phd-candidate': { title: 'PhD Candidate', headline: 'Doctoral researcher' },
    'phd-graduate': { title: 'PhD', headline: 'PhD researcher' },
    postdoc: { title: 'Postdoctoral Researcher', headline: 'Postdoctoral researcher' },
  },
  affiliation: { name: '', short: '', department: '', url: '' },
  researchAreas: [],
  researchStatement: '',
  thesis: null,
  availability: { show: false, message: '' },
  contact: { email: '', fullTextRequestEmail: '' },
  extraLinks: [],
  site: { url: '', titleSuffix: '' },
  privacy: { showPhone: false, showAddress: false, showPersonalInfo: false, showReferences: false },
  cvDocuments: [],
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function isHttpUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

/**
 * Merge raw profile JSON with defaults and the CV header.
 * Never throws: invalid fields fall back to defaults and are reported by validateProfile.
 */
export function normalizeProfile(rawProfile, cv) {
  const raw = isPlainObject(rawProfile) ? rawProfile : {}
  const header = cv?.header ?? {}
  const roles = { ...DEFAULT_PROFILE.roles }
  if (isPlainObject(raw.roles)) {
    for (const [stage, role] of Object.entries(raw.roles)) {
      if (isPlainObject(role)) roles[stage] = { ...roles[stage], ...role }
    }
  }

  const careerStage = CAREER_STAGES.includes(raw.careerStage) ? raw.careerStage : DEFAULT_PROFILE.careerStage
  const role = roles[careerStage] ?? DEFAULT_PROFILE.roles[careerStage]
  const affiliation = { ...DEFAULT_PROFILE.affiliation, ...(isPlainObject(raw.affiliation) ? raw.affiliation : {}) }
  const contact = { ...DEFAULT_PROFILE.contact, ...(isPlainObject(raw.contact) ? raw.contact : {}) }
  contact.email = asString(contact.email) || asString(header.email)
  contact.fullTextRequestEmail = asString(contact.fullTextRequestEmail) || contact.email
  const privacy = { ...DEFAULT_PROFILE.privacy, ...(isPlainObject(raw.privacy) ? raw.privacy : {}) }
  const site = { ...DEFAULT_PROFILE.site, ...(isPlainObject(raw.site) ? raw.site : {}) }
  site.url = asString(site.url).replace(/\/+$/, '')

  const headerLinks = Array.isArray(header.links) ? header.links : []
  const extraLinks = Array.isArray(raw.extraLinks)
    ? raw.extraLinks.filter((link) => isPlainObject(link) && asString(link.label) && isHttpUrl(link.url))
    : []
  const seenLabels = new Set()
  const links = [...headerLinks, ...extraLinks].filter((link) => {
    if (seenLabels.has(link.label)) return false
    seenLabels.add(link.label)
    return true
  })

  const cvDocuments = (Array.isArray(raw.cvDocuments) ? raw.cvDocuments : [])
    .filter((document) => isPlainObject(document) && asString(document.id) && asString(document.output))
    .map((document) => ({
      id: asString(document.id),
      label: asString(document.label) || 'CV',
      source: asString(document.source),
      output: asString(document.output).replace(/\\/g, '/'),
      fileName: asString(document.output).split(/[\\/]/).pop(),
      primary: Boolean(document.primary),
    }))
  if (cvDocuments.length && !cvDocuments.some((document) => document.primary)) cvDocuments[0].primary = true

  const thesis = isPlainObject(raw.thesis) && asString(raw.thesis.title)
    ? { title: asString(raw.thesis.title), status: asString(raw.thesis.status) }
    : null

  return {
    name: asString(raw.name) || asString(header.name),
    careerStage,
    roleTitle: asString(role?.title),
    headline: asString(role?.headline),
    affiliation: {
      name: asString(affiliation.name),
      short: asString(affiliation.short) || asString(affiliation.name),
      department: asString(affiliation.department),
      url: isHttpUrl(affiliation.url) ? affiliation.url : '',
    },
    shortAffiliationLine: [asString(role?.title), asString(affiliation.short) || asString(affiliation.name)].filter(Boolean).join(' · '),
    researchAreas: Array.isArray(raw.researchAreas) ? raw.researchAreas.map(asString).filter(Boolean) : [],
    researchStatement: asString(raw.researchStatement) || asString(cv?.summary),
    thesis,
    availability: {
      show: Boolean(raw.availability?.show) && Boolean(asString(raw.availability?.message)),
      message: asString(raw.availability?.message),
    },
    contact,
    phone: privacy.showPhone ? asString(header.phone) : '',
    address: privacy.showAddress ? asString(header.address) : '',
    links,
    site,
    privacy: {
      showPhone: Boolean(privacy.showPhone),
      showAddress: Boolean(privacy.showAddress),
      showPersonalInfo: Boolean(privacy.showPersonalInfo),
      showReferences: Boolean(privacy.showReferences),
    },
    cvDocuments,
  }
}

export function validateProfile(rawProfile, { fileExists = () => true } = {}) {
  const issues = { errors: [], warnings: [] }
  if (rawProfile === null || rawProfile === undefined) {
    issues.warnings.push('data/profile.json is missing; using CV header defaults')
    return issues
  }
  if (!isPlainObject(rawProfile)) {
    issues.errors.push('data/profile.json must contain a JSON object')
    return issues
  }

  if (!CAREER_STAGES.includes(rawProfile.careerStage)) {
    issues.errors.push(`profile.careerStage must be one of: ${CAREER_STAGES.join(', ')}`)
  } else if (!rawProfile.roles?.[rawProfile.careerStage]?.title) {
    issues.warnings.push(`profile.roles["${rawProfile.careerStage}"].title is empty; a generic title will be shown`)
  }

  const email = rawProfile.contact?.email
  if (email && !isEmail(email)) issues.errors.push(`profile.contact.email is not a valid address: "${email}"`)
  const requestEmail = rawProfile.contact?.fullTextRequestEmail
  if (requestEmail && !isEmail(requestEmail)) {
    issues.errors.push(`profile.contact.fullTextRequestEmail is not a valid address: "${requestEmail}"`)
  }

  for (const link of Array.isArray(rawProfile.extraLinks) ? rawProfile.extraLinks : []) {
    if (!isPlainObject(link) || !asString(link.label) || !isHttpUrl(link.url)) {
      issues.errors.push(`profile.extraLinks entry needs a label and an http(s) url: ${JSON.stringify(link)}`)
    }
  }

  const siteUrl = asString(rawProfile.site?.url)
  if (siteUrl && !isHttpUrl(siteUrl)) issues.errors.push(`profile.site.url must be an absolute http(s) URL: "${siteUrl}"`)
  if (!siteUrl) issues.warnings.push('profile.site.url is empty; sitemap, canonical URL and social previews are disabled until it is set')

  if (rawProfile.affiliation?.url && !isHttpUrl(rawProfile.affiliation.url)) {
    issues.errors.push(`profile.affiliation.url must be an absolute http(s) URL: "${rawProfile.affiliation.url}"`)
  }

  const documents = Array.isArray(rawProfile.cvDocuments) ? rawProfile.cvDocuments : []
  const ids = new Set()
  const outputs = new Set()
  for (const document of documents) {
    if (!isPlainObject(document) || !asString(document.id) || !asString(document.output)) {
      issues.errors.push(`profile.cvDocuments entry needs id and output: ${JSON.stringify(document)}`)
      continue
    }
    if (ids.has(document.id)) issues.errors.push(`Duplicate profile.cvDocuments id: "${document.id}"`)
    ids.add(document.id)
    if (outputs.has(document.output)) issues.errors.push(`Duplicate profile.cvDocuments output: "${document.output}"`)
    outputs.add(document.output)
    if (!/^assets\/[^/]+\.pdf$/i.test(document.output.replace(/\\/g, '/'))) {
      issues.errors.push(`CV document "${document.id}" output must be a PDF directly inside assets/: "${document.output}"`)
    }
    if (document.source && !fileExists(document.source)) {
      issues.errors.push(`CV document "${document.id}" source not found: "${document.source}"`)
    }
    if (!fileExists(document.output)) {
      issues.warnings.push(`CV document "${document.id}" has no compiled PDF yet (${document.output}); run npm run data:render-cv-pdf`)
    }
  }
  if (documents.filter((document) => document?.primary).length > 1) {
    issues.errors.push('Only one profile.cvDocuments entry may be primary')
  }

  return issues
}

export function formatNewsDate(value) {
  const [year, month, day] = String(value).split('-')
  if (!month) return year
  const monthLabel = MONTHS[Number(month) - 1]
  return day ? `${Number(day)} ${monthLabel} ${year}` : `${monthLabel} ${year}`
}

export function normalizeNews(rawNews) {
  const items = Array.isArray(rawNews) ? rawNews : []
  return items
    .filter((item) => isPlainObject(item) && NEWS_DATE_PATTERN.test(String(item.date)) && asString(item.text))
    .map((item) => ({
      date: String(item.date),
      dateLabel: formatNewsDate(item.date),
      text: asString(item.text),
      url: isHttpUrl(item.url) ? item.url : '',
    }))
    .sort((left, right) => right.date.localeCompare(left.date))
}

export function validateNews(rawNews) {
  const issues = { errors: [], warnings: [] }
  if (rawNews === null || rawNews === undefined) return issues
  if (!Array.isArray(rawNews)) {
    issues.errors.push('data/news.json must contain a JSON array')
    return issues
  }
  rawNews.forEach((item, index) => {
    if (!isPlainObject(item)) {
      issues.errors.push(`news[${index}] must be an object`)
      return
    }
    if (!NEWS_DATE_PATTERN.test(String(item.date))) {
      issues.errors.push(`news[${index}].date must be YYYY, YYYY-MM or YYYY-MM-DD: "${item.date}"`)
    }
    if (!asString(item.text)) issues.errors.push(`news[${index}].text is empty`)
    if (item.url && !isHttpUrl(item.url)) issues.errors.push(`news[${index}].url must be an absolute http(s) URL`)
  })
  return issues
}

function authorTokens(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s.]/g, ' ')
    .split(/[\s.]+/)
    .filter(Boolean)
}

/**
 * Build a matcher that recognises the profile owner in author strings such as
 * "Minhaz Mahmood", "M. Mahmood", "Mahmood M." or "Mahmood, M.".
 */
export function createSelfAuthorMatcher(name) {
  const tokens = authorTokens(name)
  if (!tokens.length) return () => false
  const lastName = tokens.at(-1)
  const firstInitial = tokens[0][0]

  return (author) => {
    const candidate = authorTokens(author)
    if (!candidate.includes(lastName)) return false
    const others = candidate.filter((token) => token !== lastName)
    return others.length === 0 || others.some((token) => token[0] === firstInitial)
  }
}

export function deriveAuthorRole(authors, isSelf) {
  const named = (authors ?? []).filter((author) => !/^et\s+al\.?$/i.test(String(author).trim()))
  if (!named.length) return 'unknown'
  const index = named.findIndex((author) => isSelf(author))
  if (index === 0) return 'first'
  if (index > 0) return 'co'
  return 'unknown'
}
