import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  createSelfAuthorMatcher,
  deriveAuthorRole,
  formatNewsDate,
  normalizeNews,
  normalizeProfile,
  validateNews,
  validateProfile,
} from '../lib/academic-data/profile.mjs'
import { bibtexKey, buildBibliography, canExportBibtex, familyName } from '../lib/academic-data/bibtex.mjs'
import { formatChem } from '../lib/academic-data/chem.mjs'
import { crossrefToOverride, findDuplicate, insertTexItem, isDoi, normalizeDoi, texItemFor } from '../lib/academic-data/crossref.mjs'
import { buildJsonLd, buildRobotsTxt, buildSiteDescription } from '../lib/academic-data/seo.mjs'
import { buildPublications, buildResearch, loadPortfolioData, validateResearch, writeJsonIfChanged } from '../lib/academic-data/build-site-data.mjs'

const CV = {
  header: { name: 'Minhaz Mahmood', email: 'owner@example.test', phone: '+1 555', address: 'Street 1', links: [{ label: 'ORCID', url: 'https://orcid.org/0000' }] },
  summary: 'CV summary',
  publications: [
    { key: 'firstpaper', title: 'First paper', venue: 'Journal A', year: 2025, slug: 'first-paper', publisherUrl: 'https://example.test/1' },
    { key: 'secondpaper', title: 'Second paper', venue: 'Journal B', year: 2024, slug: 'second-paper', publisherUrl: 'https://example.test/2' },
  ],
}
const OVERRIDES = [
  { title: 'First paper', authors: ['Minhaz Mahmood', 'Islam M.T.', 'et al.'], doi: '10.1000/one', topics: ['Oxides'] },
  { title: 'Second paper', authors: ['Noor K.', 'M. Mahmood'], doi: '10.1000/two', topics: ['Photonics'] },
]

test('profile: career stage drives title and privacy hides contact details by default', () => {
  const profile = normalizeProfile({ careerStage: 'postdoc', affiliation: { short: 'UKM', name: 'Universiti' } }, CV)
  assert.equal(profile.roleTitle, 'Postdoctoral Researcher')
  assert.equal(profile.shortAffiliationLine, 'Postdoctoral Researcher · UKM')
  assert.equal(profile.phone, '')
  assert.equal(profile.address, '')
  assert.equal(profile.contact.email, 'owner@example.test')
  assert.equal(profile.researchStatement, 'CV summary')

  const shown = normalizeProfile({ privacy: { showPhone: true } }, CV)
  assert.equal(shown.phone, '+1 555')
})

test('profile: links are merged without duplicate labels and first CV becomes primary', () => {
  const profile = normalizeProfile({
    extraLinks: [{ label: 'ORCID', url: 'https://other.test' }, { label: 'GitHub', url: 'https://github.com/x' }, { label: 'Bad', url: 'nope' }],
    cvDocuments: [{ id: 'a', output: 'assets/A.pdf' }, { id: 'b', output: 'assets/B.pdf' }],
  }, CV)
  assert.deepEqual(profile.links.map((link) => link.label), ['ORCID', 'GitHub'])
  assert.equal(profile.cvDocuments[0].primary, true)
  assert.equal(profile.cvDocuments[0].fileName, 'A.pdf')
})

test('profile validation catches bad stage, email, URLs and CV document problems', () => {
  const issues = validateProfile({
    careerStage: 'professor',
    contact: { email: 'not-an-email' },
    site: { url: 'example.com' },
    cvDocuments: [
      { id: 'a', output: 'assets/a.pdf', source: 'missing.tex', primary: true },
      { id: 'a', output: 'elsewhere/b.pdf', primary: true },
    ],
  }, { fileExists: () => false })
  const text = issues.errors.join('\n')
  assert.match(text, /careerStage/)
  assert.match(text, /contact.email/)
  assert.match(text, /site.url/)
  assert.match(text, /Duplicate profile.cvDocuments id/)
  assert.match(text, /directly inside assets/)
  assert.match(text, /source not found/)
  assert.match(text, /Only one/)
  assert.deepEqual(validateProfile({ careerStage: 'phd-candidate', roles: { 'phd-candidate': { title: 'PhD Candidate' } }, site: { url: 'https://x.test' } }).errors, [])
})

test('news: validated, formatted and sorted newest first', () => {
  assert.equal(formatNewsDate('2026-11'), 'Nov 2026')
  assert.equal(formatNewsDate('2026-03-05'), '5 Mar 2026')
  assert.equal(formatNewsDate('2025'), '2025')
  const news = normalizeNews([{ date: '2024-01', text: 'Old' }, { date: '2026-02', text: 'New', url: 'https://x.test' }, { date: 'bad', text: 'Skip' }])
  assert.deepEqual(news.map((item) => item.text), ['New', 'Old'])
  assert.match(validateNews([{ date: '2026-13', text: 'x' }]).errors[0], /date/)
  assert.match(validateNews({}).errors[0], /array/)
})

test('authorship: owner recognised in common name formats', () => {
  const isSelf = createSelfAuthorMatcher('Minhaz Mahmood')
  for (const name of ['Minhaz Mahmood', 'M. Mahmood', 'Mahmood M.', 'Mahmood, M.', 'MAHMOOD M']) assert.ok(isSelf(name), name)
  for (const name of ['Islam M.T.', 'K. Mahmood', 'Noor K.']) assert.ok(!isSelf(name), name)
  assert.equal(deriveAuthorRole(['Minhaz Mahmood', 'et al.'], isSelf), 'first')
  assert.equal(deriveAuthorRole(['Noor K.', 'M. Mahmood'], isSelf), 'co')
  assert.equal(deriveAuthorRole(['et al.'], isSelf), 'unknown')
})

test('publications: author role, topics and first-author count are derived', () => {
  const publications = buildPublications(CV, OVERRIDES, null, { selfName: 'Minhaz Mahmood' })
  assert.deepEqual(publications.items.map((item) => item.authorRole), ['first', 'co'])
  assert.deepEqual(publications.items[1].selfAuthors, ['M. Mahmood'])
  assert.equal(publications.summary.firstAuthorCount, 1)
  assert.deepEqual(publications.topics, ['Oxides', 'Photonics'])
  assert.deepEqual(publications.years, [2025, 2024])
})

test('bibtex: readable keys, unique keys in a bibliography, unverifiable entries skipped', () => {
  assert.equal(familyName('Islam M.T.'), 'Islam')
  assert.equal(familyName('Mahmood, M.'), 'Mahmood')
  assert.equal(familyName('Minhaz Mahmood'), 'Mahmood')
  assert.equal(bibtexKey({ authors: ['Minhaz Mahmood'], year: 2026, title: 'The dielectric shells' }), 'mahmood2026dielectric')
  assert.ok(!canExportBibtex({ authors: ['et al.'] }))

  const twin = { authors: ['Minhaz Mahmood'], year: 2026, title: 'Dielectric study', venue: 'J', category: 'journal' }
  const { text, count, skipped } = buildBibliography([twin, { ...twin, title: 'Dielectric other' }, { title: 'No authors', authors: ['et al.'] }], { header: 'Header line' })
  assert.equal(count, 2)
  assert.deepEqual(skipped, ['No authors'])
  assert.match(text, /^% Header line/)
  assert.match(text, /@article\{mahmood2026dielectric,/)
  assert.match(text, /@article\{mahmood2026dielectricb,/)
})

test('chem: formulas get subscripts, ordinary words and HTML stay safe', () => {
  assert.equal(formatChem('BaTiO3-based films'), 'BaTiO<sub>3</sub>-based films')
  assert.equal(formatChem('Ba1-xSrxTiO3'), 'Ba<sub>1-x</sub>Sr<sub>x</sub>TiO<sub>3</sub>')
  assert.equal(formatChem('Cs2AgBiBr6 and VO2'), 'Cs<sub>2</sub>AgBiBr<sub>6</sub> and VO<sub>2</sub>')
  assert.equal(formatChem('SCAPS-1D, FDTD, 2026, ZnO'), 'SCAPS-1D, FDTD, 2026, ZnO')
  assert.equal(formatChem('<script>x</script> & "q"'), '&lt;script&gt;x&lt;/script&gt; &amp; &quot;q&quot;')
})

test('crossref: DOI normalisation, entry mapping, duplicates and TeX insertion', () => {
  assert.equal(normalizeDoi('https://doi.org/10.1039/D5TA08034G'), '10.1039/d5ta08034g')
  assert.ok(isDoi('doi: 10.1000/abc'))
  assert.ok(!isDoi('not a doi'))

  const entry = crossrefToOverride({
    title: ['Optimizing <i>amorphous</i> films'],
    DOI: '10.1000/XYZ',
    type: 'journal-article',
    'container-title': ['Solar Energy'],
    author: [{ given: 'Minhaz', family: 'Mahmood' }, { given: 'Mohammad Tariqul', family: 'Islam' }],
    'published-print': { 'date-parts': [[2026, 1]] },
    resource: { primary: { URL: 'https://publisher.test/x' } },
  }, { selfName: 'Minhaz Mahmood', topics: ['ETL'] })
  assert.equal(entry.title, 'Optimizing amorphous films')
  assert.deepEqual(entry.authors, ['Minhaz Mahmood', 'Islam M.T.'])
  assert.equal(entry.year, 2026)
  assert.equal(entry.category, 'journal')
  assert.equal(crossrefToOverride({ title: ['P'], type: 'posted-content', author: [] }).category, 'preprint')
  assert.throws(() => crossrefToOverride({ title: [] }), /no title/)

  assert.ok(findDuplicate({ doi: '10.1000/one', title: 'x' }, OVERRIDES).override)
  assert.ok(findDuplicate({ doi: '', title: 'Second paper' }, OVERRIDES, CV.publications).inCv)

  const line = texItemFor({ ...entry, title: 'A & B_1', venue: 'Materials & Design' })
  assert.match(line, /\\textbf\{A \\& B\\_1\}/)
  const tex = '\\noindent \\textbf{Publications}\n\\begin{itemize}[leftmargin=0.25in]\n    \\item old\n\\end{itemize}'
  const updated = insertTexItem(tex, line)
  assert.ok(updated.indexOf(line) < updated.indexOf('\\item old'))
  assert.throws(() => insertTexItem('no list', line), /Publications/)
})

test('seo: JSON-LD links owner papers to the person and robots points at the sitemap', () => {
  const profile = normalizeProfile({ careerStage: 'phd-candidate', researchAreas: ['Photonics'], affiliation: { name: 'UKM' } }, CV)
  const publications = buildPublications(CV, OVERRIDES, null, { selfName: profile.name })
  const graph = buildJsonLd(profile, publications.items, { siteUrl: 'https://x.test' })['@graph']
  assert.equal(graph[0]['@type'], 'Person')
  assert.equal(graph[0]['@id'], 'https://x.test/#person')
  assert.deepEqual(graph[1].author[0], { '@id': 'https://x.test/#person' })
  assert.equal(graph[1].identifier.value, '10.1000/one')
  assert.match(buildRobotsTxt('https://x.test/repo/'), /Sitemap: https:\/\/x\.test\/repo\/sitemap\.xml/)
  assert.doesNotMatch(buildRobotsTxt(''), /Sitemap/)
  assert.match(buildSiteDescription(profile, publications.summary), /2 publications/)
})

test('research: slugs resolve to publications and invalid projects are reported', () => {
  const publications = buildPublications(CV, OVERRIDES, null, { selfName: 'Minhaz Mahmood' })
  const research = buildResearch([{ id: 'r', title: 'Theme', status: 'published', publications: ['first-paper', 'missing'] }], publications)
  assert.equal(research[0].publications.length, 1)
  assert.equal(research[0].publications[0].authorRole, 'first')
  const issues = validateResearch([{ title: 'A', status: 'done' }, { title: 'A', status: 'published', publications: [] }])
  assert.match(issues.errors.join('\n'), /status/)
  assert.match(issues.errors.join('\n'), /Duplicate/)
  assert.match(issues.warnings.join('\n'), /lists no publications/)
})

test('writeJsonIfChanged ignores generatedAt-only changes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-'))
  const file = path.join(dir, 'out.json')
  try {
    assert.equal(writeJsonIfChanged(file, { generatedAt: '2020-01-01', value: 1 }), true)
    assert.equal(writeJsonIfChanged(file, { generatedAt: '2030-01-01', value: 1 }), false)
    assert.equal(writeJsonIfChanged(file, { generatedAt: '2030-01-01', value: 2 }), true)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('repository data passes validation and every research link resolves', () => {
  const data = loadPortfolioData({ rootDir: process.cwd() })
  assert.deepEqual(data.validation.errors, [])
  assert.ok(data.research.length > 0)
  for (const project of data.research.filter((item) => item.status === 'published')) {
    assert.ok(project.publications.length > 0, project.id)
  }
  assert.ok(data.profile.cvDocuments.some((document) => document.primary))
})

test('cv parse report flags empty required sections; awards accept both colon styles', async () => {
  const { cvParseReport } = await import('../lib/academic-data/build-site-data.mjs')
  const { parseCvTex } = await import('../lib/academic-data/parse-cv-tex.mjs')
  const tex = String.raw`\section*{Awards \& Honors}
\begin{itemize}
  \item \textbf{Inside colon:} First award.
  \item \textbf{Outside colon}: Second award.
\end{itemize}
\end{document}`
  const cv = parseCvTex(tex)
  assert.deepEqual(cv.awards.map((award) => award.title), ['Inside colon', 'Outside colon'])
  const report = cvParseReport(cv)
  assert.equal(report.sections.awards, 2)
  assert.match(report.problems.join('\n'), /no experience entries parsed/)
  assert.match(report.problems.join('\n'), /no publications entries parsed/)

  const real = loadPortfolioData({ rootDir: process.cwd() }).cv
  assert.deepEqual(cvParseReport(real).problems, [])
  assert.ok(real.awards.length > 0)
})

test('publication match report lists unmatched papers first', async () => {
  const { publicationMatchReport } = await import('../lib/academic-data/build-site-data.mjs')
  const scholar = { papers: [{ title: 'First paper', citations: 3, year: 2025 }, { title: 'Unrelated Scholar item', citations: 1, year: 2020 }] }
  const report = publicationMatchReport(buildPublications(CV, OVERRIDES, scholar, { selfName: 'Minhaz Mahmood' }))
  assert.equal(report.total, 2)
  assert.equal(report.matched, 1)
  assert.equal(report.rows[0].matchType, 'unmatched')
  assert.equal(report.rows[1].citations, 3)
  assert.deepEqual(report.unmatchedScholarTitles, ['Unrelated Scholar item'])
})
