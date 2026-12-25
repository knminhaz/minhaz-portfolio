import test from 'node:test'
import assert from 'node:assert/strict'
import { coerceCitationCount, buildPublications, validatePublications } from '../lib/academic-data/build-site-data.mjs'
import { buildBibtex } from '../lib/academic-data/bibtex.mjs'

test('citation counts preserve explicit zero and unknown values', () => {
  assert.equal(coerceCitationCount(0), 0)
  assert.equal(coerceCitationCount('0'), 0)
  assert.equal(coerceCitationCount(null), null)
  assert.equal(coerceCitationCount(''), null)
  assert.equal(coerceCitationCount(-1), null)
})

test('publication evidence rejects stale slug references', () => {
  const cv = { header: { name: 'A' }, publications: [{ key: 'paper', title: 'Paper', venue: 'Journal', year: 2024, slug: 'paper', publisherUrl: 'https://example.test/paper' }] }
  const publications = buildPublications(cv, [], null)
  const invalid = validatePublications(cv, [], publications, { research: ['missing'] })
  const valid = validatePublications(cv, [], publications, { research: ['paper'] })
  assert.ok(invalid.errors.some((error) => error.includes('unknown publication slug')))
  assert.equal(valid.errors.length, 0)
})

test('BibTeX escapes syntax and preserves et al. semantics', () => {
  const entry = buildBibtex({
    slug: 'paper_2024', category: 'journal', authors: ['A & B', 'et al.'],
    title: 'Heat_% study', venue: 'Journal {A}', year: 2024, doi: '10.1000/example',
  })
  assert.match(entry, /A \\& B and others/)
  assert.match(entry, /Heat\\_\\% study/)
  assert.match(entry, /Journal \\{A\\}/)
  assert.match(entry, /doi = \{10\.1000\/example\}/)
  assert.throws(() => buildBibtex({ title: 'Unknown authors', authors: ['et al.'] }), /verified author/)
})
