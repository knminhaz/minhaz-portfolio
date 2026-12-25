// Structured data and crawler files derived from the same portfolio data the UI uses.

export function buildSiteTitle(profile) {
  return [profile.name, profile.site.titleSuffix].filter(Boolean).join(' | ')
}

export function buildSiteDescription(profile, summary) {
  const role = [profile.roleTitle, profile.affiliation.name].filter(Boolean).join(', ')
  const areas = profile.researchAreas.length ? ` Research: ${profile.researchAreas.join(', ')}.` : ''
  const metrics = [
    `${summary.total} publications`,
    summary.totalCitations !== null && summary.totalCitations !== undefined ? `${summary.totalCitations} citations` : '',
    summary.hIndex !== null && summary.hIndex !== undefined ? `h-index ${summary.hIndex}` : '',
  ].filter(Boolean).join(' · ')
  return `${profile.name}${role ? `, ${role}` : ''}.${areas} ${metrics}.`.replace(/\s+/g, ' ').trim()
}

/** schema.org Person + ScholarlyArticle graph for search engines and academic crawlers. */
export function buildJsonLd(profile, publications, { siteUrl = profile.site.url } = {}) {
  const personId = siteUrl ? `${siteUrl}/#person` : '#person'
  const sameAs = profile.links.map((link) => link.url).filter(Boolean)
  const person = {
    '@type': 'Person',
    '@id': personId,
    name: profile.name,
    jobTitle: profile.roleTitle || undefined,
    description: profile.researchStatement || undefined,
    email: profile.contact.email ? `mailto:${profile.contact.email}` : undefined,
    url: siteUrl || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    knowsAbout: profile.researchAreas.length ? profile.researchAreas : undefined,
    affiliation: profile.affiliation.name
      ? {
          '@type': 'CollegeOrUniversity',
          name: profile.affiliation.name,
          url: profile.affiliation.url || undefined,
        }
      : undefined,
  }

  const articles = (publications ?? []).map((publication) => ({
    '@type': 'ScholarlyArticle',
    headline: publication.title,
    name: publication.title,
    datePublished: publication.year ? String(publication.year) : undefined,
    author: publication.authors
      .filter((author) => !/^et\s+al\.?$/i.test(author))
      .map((author) => (publication.selfAuthors?.includes(author) ? { '@id': personId } : { '@type': 'Person', name: author })),
    isPartOf: publication.venue ? { '@type': 'Periodical', name: publication.venue } : undefined,
    sameAs: publication.doiUrl || undefined,
    url: publication.publisherUrl || publication.doiUrl || undefined,
    identifier: publication.doi ? { '@type': 'PropertyValue', propertyID: 'DOI', value: publication.doi } : undefined,
  }))

  return JSON.parse(JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, ...articles] }))
}

/** siteUrl is the public URL of the site root, including any sub-path (e.g. GitHub project pages). */
export function buildRobotsTxt(siteUrl) {
  const lines = ['User-agent: *', 'Allow: /']
  if (siteUrl) lines.push(`Sitemap: ${siteUrl.replace(/\/+$/, '')}/sitemap.xml`)
  return `${lines.join('\n')}\n`
}
