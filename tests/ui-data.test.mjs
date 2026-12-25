import test from 'node:test'
import assert from 'node:assert/strict'
import { CITATION_STYLES, canCite, formatCitation, parseAuthorName } from '../lib/academic-data/citation.mjs'
import { buildSearchIndex, foldText, searchIndex } from '../lib/academic-data/search.mjs'
import { OPTIONAL_SECTIONS, dateSortKey, loadOptionalSections, normalizeOptionalSection, validateOptionalSection } from '../lib/academic-data/sections.mjs'
import { authorPosition, authorshipSummary, buildImpactLookup, buildRankingLookup, citationGrowth, validateRankings } from '../lib/academic-data/metrics.mjs'
import { crossrefToOverride } from '../lib/academic-data/crossref.mjs'
import { buildResearch, normalizeYearlyCitations, validateResearch } from '../lib/academic-data/build-site-data.mjs'

const paper = {
  slug: 'paper', category: 'journal', title: 'Optimizing amorphous BaTiO3 as an electron transport layer.',
  authors: ['Minhaz Mahmood', 'Islam M.T.', 'Alawad D.M.A.'], venue: 'Solar Energy', year: 2026,
  doi: '10.1016/j.solener.2025.114148',
}

test('citation: author names parse in "Given Family", "Family I.I." and "Family, I." forms', () => {
  assert.deepEqual(parseAuthorName('Minhaz Mahmood'), { family: 'Mahmood', initials: ['M'] })
  assert.deepEqual(parseAuthorName('Islam M.T.'), { family: 'Islam', initials: ['M', 'T'] })
  assert.deepEqual(parseAuthorName('Mahmood, M.'), { family: 'Mahmood', initials: ['M'] })
  assert.equal(parseAuthorName('et al.'), null)
  assert.equal(parseAuthorName(''), null)
})

test('citation: APA 7 lists authors with "&", strips the doubled period and links the DOI', () => {
  assert.equal(
    formatCitation(paper, 'apa'),
    'Mahmood, M., Islam, M. T., & Alawad, D. M. A. (2026). Optimizing amorphous BaTiO3 as an electron transport layer. Solar Energy. https://doi.org/10.1016/j.solener.2025.114148',
  )
  assert.equal(formatCitation({ ...paper, authors: ['Minhaz Mahmood', 'Islam M.T.'] }, 'apa').split(' (')[0], 'Mahmood, M., & Islam, M. T.')
})

test('citation: IEEE uses initials first, curly quotes and the DOI', () => {
  assert.equal(
    formatCitation(paper, 'ieee'),
    'M. Mahmood, M. T. Islam, and D. M. A. Alawad, “Optimizing amorphous BaTiO3 as an electron transport layer,” Solar Energy, 2026, doi: 10.1016/j.solener.2025.114148.',
  )
  const noDoi = { ...paper, doi: '', publisherUrl: 'https://example.test/p' }
  assert.match(formatCitation(noDoi, 'ieee'), /Available: https:\/\/example\.test\/p$/)
})

test('citation: an incomplete author list keeps "et al." truthfully in every style', () => {
  const partial = { ...paper, authors: ['Minhaz Mahmood', 'Islam M.T.', 'et al.'] }
  assert.match(formatCitation(partial, 'apa'), /^Mahmood, M\., Islam, M\. T\., et al\. \(2026\)/)
  assert.match(formatCitation(partial, 'ieee'), /^M\. Mahmood et al\., /)
  assert.match(formatCitation(partial, 'bibtex'), /and others/)
})

test('citation: HTML output escapes text and italicises the venue; unverifiable entries are refused', () => {
  const html = formatCitation({ ...paper, title: 'A <b> & C', venue: 'J. Phys. & Chem.' }, 'apa', { html: true })
  assert.match(html, /A &lt;b&gt; &amp; C/)
  assert.match(html, /<em>J\. Phys\. &amp; Chem<\/em>/)
  assert.equal(canCite({ authors: ['et al.'] }), false)
  assert.throws(() => formatCitation({ ...paper, authors: ['et al.'] }, 'apa'), /verified author/)
  assert.throws(() => formatCitation(paper, 'harvard'), /Unknown citation style/)
  assert.deepEqual(CITATION_STYLES.map((style) => style.id), ['apa', 'ieee', 'bibtex'])
})

test('search: diacritics fold, all terms must match, title hits outrank body hits', () => {
  const index = buildSearchIndex({
    sections: [{ id: 'publications', label: 'Publications', keywords: 'papers articles' }, { id: 'cv', label: 'CV', keywords: 'education' }],
    research: [{ id: 'plasmonics', title: 'Plasmonic light management', question: 'resonances', methods: ['FDTD'], status: 'published' }],
    publications: [
      { slug: 'a', title: 'Dielectric shells in plasmonic cells', venue: 'J. Mater. Chem. A', year: 2026, topics: ['Plasmonics'] },
      { slug: 'b', title: 'Sputtered BaTiO3 films', venue: 'Solar Energy', year: 2026, authorsLabel: 'Müller', topics: ['FDTD'] },
    ],
  })
  assert.equal(foldText('Müller'), 'muller')
  assert.deepEqual(searchIndex(index, 'muller').map((entry) => entry.id), ['publication:b'])
  assert.deepEqual(searchIndex(index, 'plasmonic').map((entry) => entry.id), ['research:plasmonics', 'publication:a'])
  assert.deepEqual(searchIndex(index, 'fdtd 2026').map((entry) => entry.id), ['publication:b'])
  assert.deepEqual(searchIndex(index, '').map((entry) => entry.kind), ['section', 'section'])
  assert.deepEqual(searchIndex(index, 'papers').map((entry) => entry.target), [{ type: 'section', id: 'publications' }])
  assert.equal(searchIndex(index, 'c++ (').length, 0)
})

test('optional sections: incomplete entries dropped, newest first, "present" on top, methods keep order', () => {
  const talks = normalizeOptionalSection('talks', [
    { title: 'Old', event: 'Conf A', date: '2023-05-02', type: 'oral' },
    { title: 'New', event: 'Conf B', date: '2025-11', type: 'unknown-type', url: 'javascript:alert(1)' },
    { title: 'Missing event', date: '2025' },
  ])
  assert.deepEqual(talks.map((talk) => [talk.title, talk.dateLabel, talk.type, talk.url]), [['New', 'Nov 2025', '', ''], ['Old', '2 May 2023', 'oral', '']])
  const teaching = normalizeOptionalSection('teaching', [
    { role: 'TA', course: 'Circuits', institution: 'UKM', date: '2022 - 2023' },
    { role: 'Lecturer', course: 'Optics', institution: 'UKM', date: '2024 - Present' },
  ])
  assert.deepEqual(teaching.map((entry) => entry.course), ['Optics', 'Circuits'])
  const methods = normalizeOptionalSection('methods', [{ category: 'Simulation', items: ['FDTD', ' '] }, { category: 'Lab', items: ['Sputtering'] }, { category: 'Empty', items: [] }])
  assert.deepEqual(methods, [{ category: 'Simulation', description: '', items: ['FDTD'] }, { category: 'Lab', description: '', items: ['Sputtering'] }])
  assert.equal(dateSortKey('Mar 2025') < dateSortKey('2025-04'), true)
  assert.throws(() => normalizeOptionalSection('blog', []), /Unknown optional section/)
})

test('optional sections: validation reports structure, required fields, URLs and unknown talk types', () => {
  assert.deepEqual(validateOptionalSection('talks', null), { errors: [], warnings: [] })
  assert.deepEqual(validateOptionalSection('service', {}).errors, ['data/service.json must contain a JSON array'])
  const issues = validateOptionalSection('talks', [{ title: 'T', event: '', date: '2025', type: 'webinar', url: 'ftp://x' }, 'bad'])
  assert.ok(issues.errors.includes('data/talks.json[0].event is required'))
  assert.ok(issues.errors.includes('data/talks.json[0].url must be an absolute http(s) URL'))
  assert.ok(issues.errors.includes('data/talks.json[1] must be an object'))
  assert.ok(issues.warnings.some((warning) => warning.includes('"webinar"')))
  assert.ok(validateOptionalSection('methods', [{ category: 'X', items: [] }]).errors.includes('data/methods.json[0].items is required'))
  const loaded = loadOptionalSections((file) => (file === OPTIONAL_SECTIONS.service.file ? [{ role: 'Reviewer', organisation: 'Solar Energy' }] : null))
  assert.equal(loaded.sections.service.length, 1)
  assert.deepEqual(loaded.sections.talks, [])
  assert.equal(loaded.issues.flatMap((entry) => entry.errors).length, 0)
})

test('yearly citations: accepts list or map, fills missing years with zero, empty when unknown', () => {
  assert.deepEqual(normalizeYearlyCitations([{ year: 2023, citations: 5 }, { year: 2025, citations: 40 }, { year: 'x', citations: 1 }]), [
    { year: 2023, citations: 5 }, { year: 2024, citations: 0 }, { year: 2025, citations: 40 },
  ])
  assert.deepEqual(normalizeYearlyCitations({ 2024: '3' }), [{ year: 2024, citations: 3 }])
  assert.deepEqual(normalizeYearlyCitations([]), [])
  assert.deepEqual(normalizeYearlyCitations(undefined), [])
})

test('research cards: summary falls back to contribution; unsafe figures and unknown diagrams are rejected', () => {
  const publications = { items: [] }
  const [project] = buildResearch([{ id: 'p', title: 'P', status: 'ongoing', contribution: 'C', diagram: 'layers', figure: { src: 'javascript:x', alt: '' } }], publications)
  assert.equal(project.summary, 'C')
  assert.equal(project.diagram, 'layers')
  assert.equal(project.figure, null)
  const [own] = buildResearch([{ id: 'q', title: 'Q', status: 'ongoing', summary: 'S', figure: { src: '/figures/q.png', alt: 'My figure' } }], publications)
  assert.deepEqual([own.summary, own.figure], ['S', { src: '/figures/q.png', alt: 'My figure' }])
  const issues = validateResearch([{ id: 'r', title: 'R', status: 'ongoing', question: 'q', approach: 'a', contribution: 'c', diagram: 'spiral', figure: { src: 'http://x' } }])
  assert.ok(issues.errors.some((error) => error.includes('figure.src')))
  assert.ok(issues.warnings.some((warning) => warning.includes('diagram must be one of')))
  assert.ok(issues.warnings.some((warning) => warning.includes('alt text')))
})

test('deploy status: GitHub remotes parse and workflow runs collapse to one state', async () => {
  const { parseGitHubRepo, summarizeRuns } = await import('../scripts/deploy-status.mjs')
  assert.equal(parseGitHubRepo('https://github.com/knminhaz/minhaz-portfolio.git'), 'knminhaz/minhaz-portfolio')
  assert.equal(parseGitHubRepo('git@github.com:owner/repo.git'), 'owner/repo')
  assert.equal(parseGitHubRepo('https://gitlab.com/owner/repo.git'), null)
  assert.equal(summarizeRuns([]).state, 'none')
  assert.equal(summarizeRuns([{ name: 'Deploy', status: 'in_progress', conclusion: null }]).state, 'running')
  assert.equal(summarizeRuns([{ name: 'Deploy', status: 'completed', conclusion: 'success' }, { name: 'CI', status: 'completed', conclusion: 'skipped' }]).state, 'success')
  const failed = summarizeRuns([{ name: 'Deploy', status: 'completed', conclusion: 'failure' }])
  assert.deepEqual([failed.state, failed.lines], ['failure', ['Deploy: failure']])
})

test('metrics: author position needs a complete list; first-author citations and share are derived', () => {
  const isSelf = (author) => author === 'Me'
  assert.equal(authorPosition(['Me', 'et al.'], isSelf), 'first')
  assert.equal(authorPosition(['A', 'Me', 'et al.'], isSelf), 'unknown')
  assert.equal(authorPosition(['A', 'Me', 'B'], isSelf), 'middle')
  assert.equal(authorPosition(['A', 'Me'], isSelf), 'last')
  assert.equal(authorPosition(['A'], isSelf), 'unknown')
  const items = [
    { authorPosition: 'first', authorRole: 'first', citations: 6 },
    { authorPosition: 'first', authorRole: 'first', citations: null },
    { authorPosition: 'middle', authorRole: 'co', citations: 4 },
  ]
  assert.deepEqual(authorshipSummary(items, 10), { positions: { first: 2, middle: 1, last: 0, unknown: 0 }, firstAuthorCitations: 6, firstAuthorCitationShare: 60 })
  assert.equal(authorshipSummary(items, null).firstAuthorCitationShare, null)
})

test('metrics: a running year is compared only when already ahead, else the last complete years', () => {
  const series = [{ year: 2024, citations: 5 }, { year: 2025, citations: 43 }, { year: 2026, citations: 78 }]
  assert.deepEqual(citationGrowth(series, '2026-12-25T00:00:00Z'), { year: 2026, citations: 78, previous: 43, percent: 81, partial: true })
  assert.equal(citationGrowth([...series, { year: 2027, citations: 3 }], '2027-01-10T00:00:00Z').partial, false)
  assert.equal(citationGrowth([], '2026-12-25T00:00:00Z'), null)
  assert.equal(citationGrowth(series, null), null)
})

test('metrics: journal quartiles stay hidden until approved and are validated', () => {
  const raw = { source: 'SCImago', year: 2024, journals: [{ venue: 'Solar Energy', quartile: 'Q1' }, { venue: 'Interactions', quartile: '' }] }
  assert.equal(buildRankingLookup({ ...raw, approved: false }).size, 0)
  assert.equal(buildRankingLookup({ ...raw, approved: 'true' }).size, 0)
  assert.equal(buildRankingLookup({ ...raw, approved: true }).size, 1)
  assert.equal(validateRankings({ ...raw, approved: true }, ['Solar Energy', 'Interactions']).errors.length, 0)
  assert.ok(validateRankings({ approved: true, journals: [{ venue: 'X', quartile: 'Q9' }] }).errors.length >= 2)
})

test('metrics: JCR impact factors use the latest year and have their own approval switch', () => {
  const jcr = { source: 'JCR', journals: [{ venue: 'Solar Energy', quartile: 'Q2', impactFactor: { 2025: 7.9, 2024: 6.6 } }] }
  assert.equal(buildImpactLookup({ approved: true, journals: [], jcr }).size, 0)
  const [impact] = buildImpactLookup({ journals: [], jcr: { ...jcr, approved: true } }).values()
  assert.deepEqual(impact, { year: 2025, value: 7.9, quartile: 'Q2', source: 'JCR' })
  assert.ok(validateRankings({ journals: [], jcr: { journals: [{ venue: 'X', impactFactor: { 2025: '4,6' } }] } }).errors.some((error) => error.includes('impactFactor')))
})

test('preprints: Authorea venue is recognised and APA marks them as preprints', () => {
  const entry = crossrefToOverride({ title: ['T'], DOI: '10.22541/au.1', type: 'posted-content', publisher: 'Wiley', issued: { 'date-parts': [[2026]] }, author: [{ given: 'A', family: 'B' }] })
  assert.deepEqual([entry.venue, entry.category], ['Authorea', 'preprint'])
  assert.match(formatCitation(entry, 'apa'), /T \[Preprint\]\. Authorea\./)
})
