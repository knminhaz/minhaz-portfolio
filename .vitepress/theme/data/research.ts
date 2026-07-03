export interface ResearchProject {
  title: string
  problem: string
  method: string
  result: string
  tags: string[]
  status: 'published' | 'progress'
  statusLabel: string
  image?: string
}

export const RESEARCH_PROJECTS: ResearchProject[] = [
  {
    title: 'Bio-Inspired Nano-Architectures for Light Funnelling',
    problem: 'Broadband light trapping in thin perovskite absorbers usually comes with geometry or fabrication penalties.',
    method: 'Moth-eye and chloroplast-inspired nanophotonic structures modeled in Lumerical FDTD.',
    result: 'Builds a photon-management design path that extends optical path length without simply increasing absorber thickness.',
    tags: ['Lumerical FDTD', 'Nanophotonics', 'Bio-inspired'],
    status: 'progress',
    statusLabel: 'In progress',
    image: '/research-project-1.png',
  },
  {
    title: 'Novel Oxide Electron Transport Layers',
    problem: 'Conventional ETLs still bottleneck efficiency and thermal stability in perovskite devices.',
    method: 'Cu-doped SrTiO3, Sr-doped BaTiO3, and amorphous BaTiO3 studied through combined optical and electronic simulation.',
    result: 'Identifies oxide ETL candidates that improve transport, photon harvesting, and thermal robustness.',
    tags: ['SCAPS-1D', 'FDTD', 'ETL engineering', 'RF sputtering'],
    status: 'published',
    statusLabel: 'Published',
    image: '/research-project-2.png',
  },
  {
    title: 'Plasmonic Enhancement and Resonant Mode Tuning',
    problem: 'Plasmonic enhancement is powerful but difficult to control without adding parasitic loss.',
    method: 'Dielectric-shell resonant tuning and bowtie nanoantenna studies across solar-cell and biosensing contexts.',
    result: 'Shows how resonance engineering can shift plasmonic structures from intuition-driven tuning to deliberate spectral design.',
    tags: ['Plasmonics', 'Nanoantennas', 'Photon capture'],
    status: 'published',
    statusLabel: 'Published',
    image: '/research-project-3.png',
  },
  {
    title: 'Lead-Free Cs2AgBiBr6 Double Perovskites',
    problem: 'Lead-free alternatives remain constrained by weaker transport and optical absorption.',
    method: 'Coupled SCAPS and FDTD studies to map band alignment, recombination, and absorption limits.',
    result: 'Establishes a computational design envelope for safer double-perovskite absorber stacks.',
    tags: ['Lead-free', 'SCAPS-1D', 'Device physics'],
    status: 'published',
    statusLabel: 'Published',
  },
  {
    title: 'Multi-Physics Co-Simulation Pipeline',
    problem: 'Optical, electrical, and thermal predictions are often separated into disconnected simulation workflows.',
    method: 'Lumerical FDTD, CHARGE, and HEAT orchestrated through Python automation for shared device-state analysis.',
    result: 'Creates the basis for end-to-end J-V, EQE, and thermal-stability prediction from one research pipeline.',
    tags: ['Lumerical CHARGE', 'Lumerical HEAT', 'Python automation'],
    status: 'progress',
    statusLabel: 'Active development',
  },
]
