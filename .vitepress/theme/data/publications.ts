export type PublicationCategory = 'journal' | 'preprint'

export interface PublicationRecord {
  title: string
  authors: string
  venue: string
  year: number
  doi: string
  doiUrl: string
  publisherUrl: string
  citations: number
  category: PublicationCategory
  highlight?: boolean
}

export const PUBLICATIONS: PublicationRecord[] = [
  {
    title: 'Dielectric shells as resonant mode tuners: unlocking superior visible-spectrum photon capture in plasmonic perovskite solar cells',
    authors: 'Mahmood M., et al.',
    venue: 'Journal of Materials Chemistry A',
    year: 2026,
    doi: '10.1039/D5TA08034G',
    doiUrl: 'https://doi.org/10.1039/D5TA08034G',
    publisherUrl: 'https://pubs.rsc.org/en/content/articlelanding/2026/ta/d5ta08034g',
    citations: 0,
    category: 'journal',
  },
  {
    title: 'Optimizing amorphous BaTiO3 as an electron transport layer: A study of competing optical and electronic properties under low-power sputtering',
    authors: 'Mahmood M., Islam M.T., Alawad D.M.A., Alenezi A.M., Alkhrijah Y., Alam M.N.E., et al.',
    venue: 'Solar Energy',
    year: 2026,
    doi: '10.1016/j.solener.2025.114148',
    doiUrl: 'https://doi.org/10.1016/j.solener.2025.114148',
    publisherUrl: 'https://www.sciencedirect.com/science/article/abs/pii/S0038092X25009119',
    citations: 0,
    category: 'journal',
  },
  {
    title: 'Superiority of Strontium-Doped Barium Titanate as an Electron Transport for Perovskite Solar Cells for Enhanced Efficiency and Thermal Stability',
    authors: 'Mahmood M., Islam M.T., Islam M.S., Sultan S.M., Noor K., Islam M.A., Sopian K., et al.',
    venue: 'Transactions of Tianjin University',
    year: 2025,
    doi: '10.1007/s12209-024-00423-z',
    doiUrl: 'https://doi.org/10.1007/s12209-024-00423-z',
    publisherUrl: 'https://link.springer.com/article/10.1007/s12209-024-00423-z',
    citations: 4,
    category: 'journal',
  },
  {
    title: 'Flow reactor-assisted hot injection method for the synthesis of high-quality cesium bismuth iodide ink',
    authors: 'Shaikh G.U.A., Azmi F.F.A., Sadek M.S., Zulhafizhazuan W., Mosabbir A.S.M., Mahmood M., et al.',
    venue: 'Hyperfine Interactions',
    year: 2025,
    doi: '10.1007/s10751-025-02248-1',
    doiUrl: 'https://doi.org/10.1007/s10751-025-02248-1',
    publisherUrl: 'https://link.springer.com/article/10.1007/s10751-025-02248-1',
    citations: 3,
    category: 'journal',
  },
  {
    title: 'Integrated virus detection and optical trapping with a plasmonic bowtie nanoantenna: Performance in scattering biological media',
    authors: 'Noor K., Islam M.T., Alawad M.A., Mahmood M., Kirawanich P., Alkhrijah Y., et al.',
    venue: 'Research Square',
    year: 2025,
    doi: '10.21203/rs.3.rs-6874110/v1',
    doiUrl: 'https://doi.org/10.21203/rs.3.rs-6874110/v1',
    publisherUrl: 'https://www.researchsquare.com/article/rs-6874110/v1',
    citations: 1,
    category: 'preprint',
  },
  {
    title: 'Advancing perovskite solar cells: Unveiling the superior efficiency of copper-doped Strontium Titanate as a novel ETL',
    authors: 'Mahmood M., Islam M.T., Sadek M.S., Noor K., Baharuddin M.H.B., Ibrahim M., et al.',
    venue: 'Solar Energy',
    year: 2024,
    doi: '10.1016/j.solener.2024.112806',
    doiUrl: 'https://doi.org/10.1016/j.solener.2024.112806',
    publisherUrl: 'https://www.sciencedirect.com/science/article/abs/pii/S0038092X24005012',
    citations: 33,
    category: 'journal',
    highlight: true,
  },
  {
    title: 'Metal-doped perovskite oxide Ba(1-x)Sr(x)TiO3 as electron transport layer for enhanced photovoltaic performance: An FDTD study',
    authors: 'Mahmood M., Sobayel K., Noor K., Sapeli M.M.I., Hossain M.M., Alam M.N.E., et al.',
    venue: 'Solar Energy',
    year: 2024,
    doi: '10.1016/j.solener.2024.112987',
    doiUrl: 'https://doi.org/10.1016/j.solener.2024.112987',
    publisherUrl: 'https://www.sciencedirect.com/science/article/abs/pii/S0038092X24006820',
    citations: 8,
    category: 'journal',
  },
  {
    title: 'Optimizing lead-free Cs2AgBiBr6 double perovskite solar cells: insights from SCAPS and FDTD simulations',
    authors: 'Mosabbir A.S.M., Sadek M.S., Mahmood M., Hosain M.M., Sepeai S., et al.',
    venue: 'Sustainable Energy & Fuels',
    year: 2024,
    doi: '10.1039/D4SE00958D',
    doiUrl: 'https://doi.org/10.1039/D4SE00958D',
    publisherUrl: 'https://pubs.rsc.org/en/content/articlelanding/2024/se/d4se00958d',
    citations: 17,
    category: 'journal',
  },
  {
    title: 'Exploration of ZnO:SiC composite material for photovoltaic applications',
    authors: 'Mosabbir A.S.M., Sadek M.S., Mahmood M., Sultan S.M., Alshammari F., et al.',
    venue: 'Hyperfine Interactions',
    year: 2024,
    doi: '10.1007/s10751-024-02223-2',
    doiUrl: 'https://doi.org/10.1007/s10751-024-02223-2',
    publisherUrl: 'https://link.springer.com/article/10.1007/s10751-024-02223-2',
    citations: 1,
    category: 'journal',
  },
]

function computeHIndex(citations: number[]) {
  const sorted = [...citations].sort((a, b) => b - a)
  let hIndex = 0

  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index] >= index + 1) hIndex = index + 1
  }

  return hIndex
}

export const PUBLICATION_METRICS = {
  total: PUBLICATIONS.length,
  journalCount: PUBLICATIONS.filter((publication) => publication.category === 'journal').length,
  preprintCount: PUBLICATIONS.filter((publication) => publication.category === 'preprint').length,
  totalCitations: PUBLICATIONS.reduce((sum, publication) => sum + publication.citations, 0),
  hIndex: computeHIndex(PUBLICATIONS.map((publication) => publication.citations)),
  i10Index: PUBLICATIONS.filter((publication) => publication.citations >= 10).length,
}
