// @ts-ignore
import sectionsData from 'virtual:sections-data'

export interface Talk { title: string; event: string; location: string; date: string; dateLabel: string; type: string; url: string }
export interface TeachingEntry { role: string; course: string; institution: string; date: string; dateLabel: string; description: string }
export interface ServiceEntry { role: string; organisation: string; date: string; dateLabel: string; description: string; url: string }
export interface MethodGroup { category: string; description: string; items: string[] }

export interface OptionalSections {
  talks: Talk[]
  teaching: TeachingEntry[]
  service: ServiceEntry[]
  methods: MethodGroup[]
}

// Each list comes from data/<name>.json; an empty list hides its block on the site.
export const SECTIONS = sectionsData as OptionalSections
