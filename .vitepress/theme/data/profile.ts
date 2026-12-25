import { withBase } from 'vitepress'
// @ts-ignore
import profileData from 'virtual:profile-data'

export interface ProfileLink {
  label: string
  url: string
}

export interface CvDocument {
  id: string
  label: string
  fileName: string
  primary: boolean
  available: boolean
}

export interface NewsItem {
  date: string
  dateLabel: string
  text: string
  url: string
}

export interface Profile {
  name: string
  careerStage: 'phd-candidate' | 'phd-graduate' | 'postdoc'
  roleTitle: string
  headline: string
  affiliation: { name: string; short: string; department: string; url: string }
  shortAffiliationLine: string
  researchAreas: string[]
  researchStatement: string
  thesis: { title: string; status: string } | null
  availability: { show: boolean; message: string }
  contact: { email: string; fullTextRequestEmail: string }
  phone: string
  address: string
  links: ProfileLink[]
  privacy: { showPhone: boolean; showAddress: boolean; showPersonalInfo: boolean; showReferences: boolean }
  cvDocuments: CvDocument[]
}

export const PROFILE = profileData.profile as Profile
export const NEWS = profileData.news as NewsItem[]

export const CV_DOCUMENTS = PROFILE.cvDocuments
  .filter((document) => document.available)
  .map((document) => ({ ...document, href: withBase(`/files/${document.fileName}`) }))
export const PRIMARY_CV = CV_DOCUMENTS.find((document) => document.primary) ?? CV_DOCUMENTS[0] ?? null
export const BIBTEX_HREF = withBase('/publications.bib')
