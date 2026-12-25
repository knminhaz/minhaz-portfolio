export type PublicationCategory = 'journal' | 'preprint'

export interface PublicationRecord {
  slug: string
  key: string
  title: string
  shortTitle: string
  authors: string[]
  authorsLabel: string
  venue: string
  year: number
  doi: string
  doiUrl: string
  publisherUrl: string
  scholarUrl: string
  citations: number | null
  category: PublicationCategory
  topics: string[]
  summary: string
  featured: boolean
  sourceTitle: string
  abstract: string
  authorRole: 'first' | 'co' | 'unknown'
  authorPosition: 'first' | 'middle' | 'last' | 'unknown'
  ranking: { quartile: string; source: string; year: number } | null
  impact: { year: number; value: number; quartile: string; source: string } | null
  selfAuthors: string[]
}

// @ts-ignore
import publicationsData from 'virtual:publications-data'

export const PUBLICATIONS = publicationsData.items as PublicationRecord[]
export const PUBLICATION_METRICS = publicationsData.summary
export const PUBLICATION_TOPICS = (publicationsData.topics ?? []) as string[]
export const PUBLICATION_FEATURED = publicationsData.featured as PublicationRecord[]
export const PUBLICATION_SPOTLIGHTS = {
  latest: publicationsData.latest as PublicationRecord | null,
  mostCited: publicationsData.mostCited as PublicationRecord | null,
}
