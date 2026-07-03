declare module 'virtual:cv-data' {
  interface CVSkillGroup { category: string; items: string[] }
  interface CVEntry      { org: string; location: string; role: string; date: string; bullets: string[] }
  interface CVEducation  { institution: string; location: string; degree: string; date: string }
  interface CVGrant      { title: string; date: string; role: string }
  interface CVPublication { title: string; venue: string; year: number; url: string }
  interface CVAward      { title: string; description: string }
  interface CVReference  { name: string; role: string; dept: string; institution: string; email: string }
  interface CVData {
    header: { name: string; address: string; phone: string; email: string; links: { label: string; url: string }[] }
    summary: string
    experience: CVEntry[]
    education:  CVEducation[]
    certifications: string[]
    skills:     CVSkillGroup[]
    grants:     CVGrant[]
    publications: CVPublication[]
    awards:     CVAward[]
    references: CVReference[]
  }
  const data: CVData
  export default data
}
