// Network access to the Crossref REST API, shared by the publication scripts.
// Optional: CROSSREF_MAILTO=you@example.org joins the polite pool.
export async function fetchCrossref(doi, { retries = 2 } = {}) {
  const mailto = process.env.CROSSREF_MAILTO
  const userAgent = `academic-portfolio-maintenance/1.0${mailto ? ` (mailto:${mailto})` : ''}`
  const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
    headers: { 'User-Agent': userAgent, Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  })
  if (response.status === 429 && retries > 0) {
    const seconds = Math.min(Number(response.headers.get('retry-after')) || 4, 20)
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
    return fetchCrossref(doi, { retries: retries - 1 })
  }
  if (response.status === 404) throw new Error(`Crossref has no record for DOI ${doi}. Check the DOI or add the entry by hand.`)
  if (!response.ok) throw new Error(`Crossref request failed: HTTP ${response.status}`)
  return (await response.json()).message
}
