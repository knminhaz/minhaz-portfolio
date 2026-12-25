const TEX_ESCAPES = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  '&': '\\&',
  '%': '\\%',
  '$': '\\$',
  '#': '\\#',
  '_': '\\_',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
}

const KEY_STOP_WORDS = new Set(['a', 'an', 'the', 'of', 'on', 'in', 'for', 'and', 'to', 'as', 'by', 'with', 'from', 'at'])

function escapeBibtex(value) {
  return String(value ?? '').replace(/[\\{}&%$#_~^]/g, (character) => TEX_ESCAPES[character])
}

function asciiWord(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function isEtAl(author) {
  return /^et\s+al\.?$/i.test(String(author).trim())
}

export function canExportBibtex(publication) {
  return (publication?.authors ?? []).some((author) => String(author).trim() && !isEtAl(author))
}

/** Family name from "Minhaz Mahmood", "Islam M.T." or "Mahmood, M.". */
export function familyName(author) {
  const value = String(author ?? '').trim()
  if (value.includes(',')) return value.split(',')[0].trim()
  const tokens = value.split(/\s+/).filter(Boolean)
  // "Islam M.T." style: initials carry dots, the family name does not.
  const nonInitials = tokens.filter((token) => !token.includes('.'))
  if (nonInitials.length < tokens.length && nonInitials.length) return nonInitials.join(' ')
  return tokens.at(-1) ?? ''
}

/** Deterministic Google-Scholar-style key: familyname + year + first significant title word. */
export function bibtexKey(publication) {
  const firstAuthor = (publication?.authors ?? []).find((author) => String(author).trim() && !isEtAl(author))
  const family = asciiWord(familyName(firstAuthor ?? '')) || 'anon'
  const year = String(publication?.year ?? '').replace(/[^0-9]/g, '') || 'nd'
  const word = String(publication?.title ?? '')
    .split(/\s+/)
    .map(asciiWord)
    .find((token) => token.length > 2 && !KEY_STOP_WORDS.has(token)) ?? 'untitled'
  return `${family}${year}${word}`
}

export function buildBibtex(publication, { key } = {}) {
  const authors = (publication.authors ?? []).map((author) => String(author).trim()).filter(Boolean)
  if (!authors.some((author) => !isEtAl(author))) {
    throw new Error('BibTeX export requires at least one verified author name')
  }

  if (isEtAl(authors.at(-1))) authors[authors.length - 1] = 'others'
  const entryKey = key ?? bibtexKey(publication)
  const entryType = publication.category === 'preprint' ? 'misc' : 'article'
  const containerField = publication.category === 'preprint' ? 'howpublished' : 'journal'
  const fields = [
    ['author', authors.join(' and ')],
    ['title', publication.title],
    [containerField, publication.venue],
    ['year', publication.year],
    publication.doi ? ['doi', publication.doi] : null,
    publication.doiUrl || publication.publisherUrl ? ['url', publication.doiUrl || publication.publisherUrl] : null,
  ].filter(Boolean)

  return `@${entryType}{${entryKey},\n${fields.map(([name, value]) => `  ${name} = {${escapeBibtex(value)}},`).join('\n')}\n}`
}

/**
 * Build a complete .bib file. Entries without verified authors are skipped and
 * reported; duplicate keys get a/b/c suffixes so the file always parses.
 */
export function buildBibliography(publications, { header = '' } = {}) {
  const used = new Map()
  const entries = []
  const skipped = []

  for (const publication of publications ?? []) {
    if (!canExportBibtex(publication)) {
      skipped.push(publication.title)
      continue
    }
    const base = bibtexKey(publication)
    const count = used.get(base) ?? 0
    used.set(base, count + 1)
    const key = count === 0 ? base : `${base}${String.fromCharCode(97 + count)}`
    entries.push(buildBibtex(publication, { key }))
  }

  const preamble = header ? `${header.split('\n').map((line) => `% ${line}`).join('\n')}\n\n` : ''
  return { text: `${preamble}${entries.join('\n\n')}\n`, count: entries.length, skipped }
}
