// Optional portfolio sections, each backed by its own data file in data/.
// A missing file or an empty array hides the section on the site.
import { formatNewsDate } from './profile.mjs'

const ISO_DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/
const HTTP_URL = /^https?:\/\/\S+$/i

export const OPTIONAL_SECTIONS = {
  talks: {
    file: 'talks.json',
    label: 'Talks and conferences',
    required: ['title', 'event', 'date'],
    types: ['invited', 'keynote', 'oral', 'poster', 'seminar'],
  },
  teaching: {
    file: 'teaching.json',
    label: 'Teaching',
    required: ['role', 'course', 'institution', 'date'],
  },
  service: {
    file: 'service.json',
    label: 'Service and peer review',
    required: ['role', 'organisation'],
  },
  methods: {
    file: 'methods.json',
    label: 'Methods and tools',
    required: ['category', 'items'],
  },
}

function asText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/** Sort key for free-text dates ("2025-03-14", "Mar 2025", "2023 - Present"): latest year wins, "present" sorts first. */
export function dateSortKey(value) {
  const text = String(value ?? '')
  if (/present|current|ongoing/i.test(text)) return 999999
  if (ISO_DATE.test(text)) {
    const [year, month = '0'] = text.split('-')
    return Number(year) * 100 + Number(month)
  }
  const years = text.match(/\b(19|20)\d{2}\b/g)
  return years ? Number(years.at(-1)) * 100 : 0
}

function dateLabel(value) {
  const text = asText(String(value ?? ''))
  return ISO_DATE.test(text) ? formatNewsDate(text) : text
}

const NORMALISERS = {
  talks: (item) => ({
    title: asText(item.title),
    event: asText(item.event),
    location: asText(item.location),
    date: asText(String(item.date)),
    dateLabel: dateLabel(item.date),
    type: OPTIONAL_SECTIONS.talks.types.includes(item.type) ? item.type : '',
    url: HTTP_URL.test(item.url ?? '') ? item.url : '',
  }),
  teaching: (item) => ({
    role: asText(item.role),
    course: asText(item.course),
    institution: asText(item.institution),
    date: asText(String(item.date)),
    dateLabel: dateLabel(item.date),
    description: asText(item.description),
  }),
  service: (item) => ({
    role: asText(item.role),
    organisation: asText(item.organisation),
    date: asText(String(item.date ?? '')),
    dateLabel: dateLabel(item.date ?? ''),
    description: asText(item.description),
    url: HTTP_URL.test(item.url ?? '') ? item.url : '',
  }),
  methods: (item) => ({
    category: asText(item.category),
    description: asText(item.description),
    items: (Array.isArray(item.items) ? item.items : []).map(asText).filter(Boolean),
  }),
}

function hasRequired(name, item) {
  return OPTIONAL_SECTIONS[name].required.every((field) =>
    field === 'items' ? Array.isArray(item.items) && item.items.some((entry) => asText(entry)) : asText(String(item[field] ?? '')),
  )
}

/** Clean, drop incomplete entries and sort newest first (methods keep the author's order). */
export function normalizeOptionalSection(name, raw) {
  const normalise = NORMALISERS[name]
  if (!normalise) throw new Error(`Unknown optional section: ${name}`)
  const items = (Array.isArray(raw) ? raw : []).filter((item) => isPlainObject(item) && hasRequired(name, item)).map(normalise)
  if (name === 'methods') return items
  return items.sort((left, right) => dateSortKey(right.date) - dateSortKey(left.date))
}

export function validateOptionalSection(name, raw) {
  const issues = { errors: [], warnings: [] }
  const spec = OPTIONAL_SECTIONS[name]
  if (!spec) {
    issues.errors.push(`Unknown optional section: ${name}`)
    return issues
  }
  if (raw === null || raw === undefined) return issues
  const where = `data/${spec.file}`
  if (!Array.isArray(raw)) {
    issues.errors.push(`${where} must contain a JSON array`)
    return issues
  }
  raw.forEach((item, index) => {
    if (!isPlainObject(item)) {
      issues.errors.push(`${where}[${index}] must be an object`)
      return
    }
    for (const field of spec.required) {
      const ok = field === 'items'
        ? Array.isArray(item.items) && item.items.some((entry) => asText(entry))
        : asText(String(item[field] ?? ''))
      if (!ok) issues.errors.push(`${where}[${index}].${field} is required`)
    }
    if (item.url && !HTTP_URL.test(item.url)) issues.errors.push(`${where}[${index}].url must be an absolute http(s) URL`)
    if (name === 'talks' && item.type && !spec.types.includes(item.type)) {
      issues.warnings.push(`${where}[${index}].type "${item.type}" is not one of ${spec.types.join(', ')}; it will be hidden`)
    }
    if (item.date && !ISO_DATE.test(String(item.date)) && !dateSortKey(item.date)) {
      issues.warnings.push(`${where}[${index}].date "${item.date}" has no year, so it sorts last`)
    }
  })
  return issues
}

export function loadOptionalSections(readJson) {
  const sections = {}
  const issues = []
  for (const [name, spec] of Object.entries(OPTIONAL_SECTIONS)) {
    const raw = readJson(spec.file)
    sections[name] = normalizeOptionalSection(name, raw)
    issues.push(validateOptionalSection(name, raw))
  }
  return { sections, issues }
}
