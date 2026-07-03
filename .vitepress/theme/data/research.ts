import { PUBLICATIONS, type PublicationRecord } from './publications'

export interface ResearchMetric {
  label: string
  value: string
}

export interface ResearchPublicationEvidence {
  slug: string
  title: string
  shortTitle: string
  venue: string
  year: number
  citations: number
  href: string
}

export interface ResearchProject {
  title: string
  problem: string
  method: string
  result: string
  tags: string[]
  status: 'published' | 'progress'
  statusLabel: string
  visualTone: 'photonics' | 'oxide' | 'plasmonics' | 'leadfree' | 'workflow'
  figureEyebrow: string
  figureCaption: string
  sourceNote: string
  metrics: ResearchMetric[]
  relatedPublications: ResearchPublicationEvidence[]
}

function getPublication(slug: string): PublicationRecord | undefined {
  return PUBLICATIONS.find((publication) => publication.slug === slug)
}

function getPublicationEvidence(...slugs: string[]): ResearchPublicationEvidence[] {
  return slugs
    .map((slug) => getPublication(slug))
    .filter((publication): publication is PublicationRecord => Boolean(publication))
    .map((publication) => ({
      slug: publication.slug,
      title: publication.title,
      shortTitle: publication.shortTitle,
      venue: publication.venue,
      year: publication.year,
      citations: publication.citations,
      href: publication.publisherUrl || publication.doiUrl || publication.scholarUrl,
    }))
}

function buildPublicationMetrics(publications: ResearchPublicationEvidence[]): ResearchMetric[] {
  const totalCitations = publications.reduce((sum, publication) => sum + publication.citations, 0)
  const latestYear = publications.reduce((latest, publication) => Math.max(latest, publication.year), 0)

  return [
    { label: 'papers', value: String(publications.length) },
    { label: 'citations', value: String(totalCitations) },
    { label: 'latest', value: latestYear ? String(latestYear) : 'n/a' },
  ]
}

const oxideEvidence = getPublicationEvidence(
  'advancing-perovskite-solar-cells-unveiling-the-superior-efficiency-of-copper-doped-strontium-titanate-as-a-novel-etl',
  'metal-doped-perovskite-oxide-ba1-xsrxtio3-as-electron-transport-layer-for-enhanced-photovoltaic-performance-an-fdtd-study',
  'superiority-of-strontium-doped-barium-titanate-as-an-electron-transport-for-perovskite-solar-cells-for-enhanced-efficiency-and-thermal-stability',
  'optimizing-amorphous-batio3-as-an-electron-transport-layer-a-study-of-competing-optical-and-electronic-properties-under-low-power-sputtering'
)

const plasmonicEvidence = getPublicationEvidence(
  'dielectric-shells-as-resonant-mode-tuners-unlocking-superior-visible-spectrum-photon-capture-in-plasmonic-perovskite-solar-cells',
  'integrated-virus-detection-and-optical-trapping-with-a-plasmonic-bowtie-nanoantenna-performance-in-scattering-biological-media'
)

const leadFreeEvidence = getPublicationEvidence(
  'optimizing-lead-free-cs2agbibr6-double-perovskite-solar-cells-insights-from-scaps-and-fdtd-simulations'
)

export const RESEARCH_PROJECTS: ResearchProject[] = [
  {
    title: 'Bio-Inspired Nano-Architectures for Light Funnelling',
    problem: 'Broadband light trapping in thin perovskite absorbers usually comes with geometry or fabrication penalties.',
    method: 'Moth-eye and chloroplast-inspired nanophotonic structures modeled in Lumerical FDTD.',
    result: 'Builds a photon-management design path that extends optical path length without simply increasing absorber thickness.',
    tags: ['Lumerical FDTD', 'Nanophotonics', 'Bio-inspired'],
    status: 'progress',
    statusLabel: 'Program track',
    visualTone: 'photonics',
    figureEyebrow: 'Optical design study',
    figureCaption: 'Geometry-led photon funneling across multi-scale surface textures and absorber interfaces.',
    sourceNote: 'No publication figure is embedded here yet. Replace this conceptual panel with an author-exported figure once the first paper or preprint is ready.',
    metrics: [
      { label: 'motifs', value: '2' },
      { label: 'focus', value: 'broadband' },
      { label: 'solver', value: 'FDTD' },
    ],
    relatedPublications: [],
  },
  {
    title: 'Novel Oxide Electron Transport Layers',
    problem: 'Conventional ETLs still bottleneck efficiency and thermal stability in perovskite devices.',
    method: 'Cu-doped SrTiO3, Sr-doped BaTiO3, and amorphous BaTiO3 studied through combined optical and electronic simulation.',
    result: 'Identifies oxide ETL candidates that improve transport, photon harvesting, and thermal robustness.',
    tags: ['SCAPS-1D', 'FDTD', 'ETL engineering', 'RF sputtering'],
    status: 'published',
    statusLabel: 'Published basis',
    visualTone: 'oxide',
    figureEyebrow: 'Article-derived evidence',
    figureCaption: 'This card consolidates the oxide-ETL publication cluster rather than using a decorative placeholder image.',
    sourceNote: 'Figures should be sourced from author-exported article panels where reuse rights are clear; until then, the visual summarizes the publication cluster itself.',
    metrics: buildPublicationMetrics(oxideEvidence),
    relatedPublications: oxideEvidence,
  },
  {
    title: 'Plasmonic Enhancement and Resonant Mode Tuning',
    problem: 'Plasmonic enhancement is powerful but difficult to control without adding parasitic loss.',
    method: 'Dielectric-shell resonant tuning and bowtie nanoantenna studies across solar-cell and biosensing contexts.',
    result: 'Shows how resonance engineering can shift plasmonic structures from intuition-driven tuning to deliberate spectral design.',
    tags: ['Plasmonics', 'Nanoantennas', 'Photon capture'],
    status: 'published',
    statusLabel: 'Published basis',
    visualTone: 'plasmonics',
    figureEyebrow: 'Resonance program',
    figureCaption: 'Published plasmonic studies anchor this theme across both photon-capture and nanoantenna sensing applications.',
    sourceNote: 'Best next upgrade is to drop in one author-exported figure from the J. Mater. Chem. A paper and one from the bowtie nanoantenna study.',
    metrics: buildPublicationMetrics(plasmonicEvidence),
    relatedPublications: plasmonicEvidence,
  },
  {
    title: 'Lead-Free Cs2AgBiBr6 Double Perovskites',
    problem: 'Lead-free alternatives remain constrained by weaker transport and optical absorption.',
    method: 'Coupled SCAPS and FDTD studies to map band alignment, recombination, and absorption limits.',
    result: 'Establishes a computational design envelope for safer double-perovskite absorber stacks.',
    tags: ['Lead-free', 'SCAPS-1D', 'Device physics'],
    status: 'published',
    statusLabel: 'Published basis',
    visualTone: 'leadfree',
    figureEyebrow: 'Lead-free device physics',
    figureCaption: 'A publication-backed case study connecting optical absorption, transport limits, and safer absorber selection.',
    sourceNote: 'This card is already linked to the published paper and is ready to accept an author-exported figure panel later.',
    metrics: buildPublicationMetrics(leadFreeEvidence),
    relatedPublications: leadFreeEvidence,
  },
  {
    title: 'Multi-Physics Co-Simulation Pipeline',
    problem: 'Optical, electrical, and thermal predictions are often separated into disconnected simulation workflows.',
    method: 'Lumerical FDTD, CHARGE, and HEAT orchestrated through Python automation for shared device-state analysis.',
    result: 'Creates the basis for end-to-end J-V, EQE, and thermal-stability prediction from one research pipeline.',
    tags: ['Lumerical CHARGE', 'Lumerical HEAT', 'Python automation'],
    status: 'progress',
    statusLabel: 'Active development',
    visualTone: 'workflow',
    figureEyebrow: 'Pipeline architecture',
    figureCaption: 'Solver orchestration is the visual subject here: one optical-to-electrical-to-thermal pipeline instead of disconnected studies.',
    sourceNote: 'This is a methods platform rather than a single paper. A future workflow diagram exported from the automation project would be the right replacement asset.',
    metrics: [
      { label: 'solvers', value: '3' },
      { label: 'outputs', value: 'J-V / EQE' },
      { label: 'mode', value: 'co-sim' },
    ],
    relatedPublications: [],
  },
]
