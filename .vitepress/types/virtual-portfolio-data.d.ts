declare module 'virtual:cv-data' {
  interface CVSkillGroup { category: string; items: string[] }
  interface CVEntry { org: string; location: string; role: string; date: string; bullets: string[] }
  interface CVEducation { institution: string; location: string; degree: string; date: string }
  interface CVGrant { title: string; date: string; role: string }
  interface CVPublication { title: string; venue: string; year: number; publisherUrl: string; key: string; slug: string }
  interface CVAward { title: string; description: string }
  interface CVReference { name: string; role: string; dept: string; institution: string; email: string }
  interface CVData {
    header: { name: string; address: string; phone: string; email: string; links: { label: string; url: string }[] }
    summary: string
    experience: CVEntry[]
    education: CVEducation[]
    certifications: string[]
    skills: CVSkillGroup[]
    grants: CVGrant[]
    publications: CVPublication[]
    awards: CVAward[]
    personalInfo: Record<string, string>
    references: CVReference[]
  }
  const data: CVData
  export default data
}

declare module 'virtual:publications-data' {
  type PublicationCategory = 'journal' | 'preprint'

  interface PublicationRecord {
    slug: string
    key: string
    title: string
    shortTitle: string
    authors: string[]
    authorsLabel: string
    venue: string
    year: number
    category: PublicationCategory
    doi: string
    doiUrl: string
    publisherUrl: string
    scholarUrl: string
    citations: number
    topics: string[]
    summary: string
    featured: boolean
    sourceTitle: string
    abstract: string
    scholarMatch: {
      matched: boolean
      matchType: string
      scholarTitle: string
    }
  }

  interface PublicationSummary {
    total: number
    journalCount: number
    preprintCount: number
    totalCitations: number
    hIndex: number
    i10Index: number
    citationsPerYear: { year: number; citations: number }[]
    citationGrowth: { year: number; citations: number; previous: number; percent: number; partial: boolean } | null
    positions: { first: number; middle: number; last: number; unknown: number }
    firstAuthorCitations: number
    firstAuthorCitationShare: number | null
    lastSyncedAt: string | null
    syncStatus: string
    scholarSource: string
    scholarProfileUrl: string
    matchedScholarPapers: number
    totalScholarPapers: number
    scholarCoverageRatio: number
  }

  interface ScholarDiagnostics {
    source: string
    syncStatus: string
    fetchMethod: string
    lastAttemptedAt: string | null
    lastSyncedAt: string | null
    totalScholarPapers: number
    matchedScholarPapers: number
    unmatchedScholarTitles: string[]
    unmatchedCvPublications: string[]
    coverageRatio: number
    profileUrl: string
    authorName: string
    warnings: string[]
    warning: string
  }

  interface PublicationsData {
    generatedAt: string
    source: {
      cv: string
      scholar: string
      overrides: string
    }
    summary: PublicationSummary
    scholarDiagnostics: ScholarDiagnostics
    featured: PublicationRecord[]
    latest: PublicationRecord | null
    mostCited: PublicationRecord | null
    items: PublicationRecord[]
  }

  const data: PublicationsData
  export default data
}

declare module 'virtual:profile-data' {
  const data: { profile: import('../theme/data/profile').Profile; news: import('../theme/data/profile').NewsItem[] }
  export default data
}

declare module 'virtual:research-data' {
  const data: import('../theme/data/research').ResearchProject[]
  export default data
}

declare module 'virtual:sections-data' {
  const data: import('../theme/data/sections').OptionalSections
  export default data
}
