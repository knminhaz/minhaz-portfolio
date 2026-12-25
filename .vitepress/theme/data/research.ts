// @ts-ignore
import researchData from 'virtual:research-data'

export interface ResearchPublicationEvidence {
  slug: string
  title: string
  venue: string
  year: number
  citations: number | null
  authorRole: 'first' | 'co' | 'unknown'
  category: 'journal' | 'preprint'
  href: string
}

export interface ResearchProject {
  id: string
  title: string
  status: 'published' | 'ongoing'
  question: string
  approach: string
  contribution: string
  methods: string[]
  summary: string
  figure: { src: string; alt: string } | null
  diagram: '' | 'layers' | 'nanoparticle' | 'metasurface' | 'lattice' | 'waves' | 'pipeline'
  publications: ResearchPublicationEvidence[]
}

// Projects and their publication links live in data/research.json; the build validates every slug.
export const RESEARCH_PROJECTS = researchData as ResearchProject[]
