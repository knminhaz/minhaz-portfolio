<script setup>
// Synchronous import — virtual:cv-data is resolved at build time by cvParser plugin.
// Falls back gracefully to hardcoded data if the module is unavailable.
// Static import — virtual:cv-data is resolved at Vite build time (pure JSON).
// A dynamic await import made this an async component, which suspends
// indefinitely on the client without a <Suspense> boundary. Static import
// keeps CVSection as a normal synchronous component.
// @ts-ignore — typed in .vitepress/types/virtual-cv.d.ts
import cvDataRaw from 'virtual:cv-data'
const parsedCV = cvDataRaw

// ── Fallback data (exact mirror of CV_2026.tex) ───────────────────────────
const EXPERIENCE = (parsedCV?.experience?.length ? parsedCV.experience : [
  { org: 'Universiti Kebangsaan Malaysia (UKM)', location: 'Selangor, Malaysia',
    role: 'Graduate Research Assistant | Faculty of Engineering & Built Environment',
    date: 'May 2024 – Present',
    bullets: [
      'Advanced research on photovoltaic properties of perovskite-based ETLs, enhancing solar cell efficiency and thermal stability.',
      'Laboratory operations: research planning, experimental execution, and maintenance of high-precision RF sputtering equipment.',
      'Mentored and supervised undergraduate students through FDTD and SCAPS-1D simulation best practices.',
    ] },
  { org: 'Unicode Technology', location: 'Dhaka, Bangladesh',
    role: 'Engineering Consultant', date: 'Mar 2019 – May 2021',
    bullets: [
      'Directed client procurement strategies, expanding company portfolio across foreign, government, and military sectors.',
      'Delivered tailored engineering service packages meeting stringent specifications for high-profile clients.',
      'Drafted project quotations, designed technical layouts, and oversaw end-to-end project delivery.',
    ] },
  { org: 'Chattermill Analytics', location: 'London, UK (Remote)',
    role: 'Data Analyst', date: 'Aug 2017 – Jul 2018',
    bullets: [
      'Analysed large-scale datasets for UBER and British Customs using advanced data-processing techniques.',
      'Generated actionable reports providing critical insights into customer reception and market trends.',
    ] },
  { org: "Bangladesh Erector's Ltd.", location: 'Bheramara, Bangladesh',
    role: 'Electrical Engineer Intern', date: '2017',
    bullets: [
      'Supervised a multidisciplinary team during critical phases of the Bheramara-HVDC power plant project.',
      'Ensured strict adherence to safety protocols and engineering standards.',
    ] },
]).map((e, i) => ({ ...e, current: i === 0 }))

const EDUCATION = parsedCV?.education?.length ? parsedCV.education : [
  { institution: 'Universiti Kebangsaan Malaysia (UKM)', location: 'Selangor, Malaysia', degree: 'Doctor of Philosophy — Electrical, Electronic & Systems Engineering', date: '2023 – Present' },
  { institution: 'United International University (UIU)',  location: 'Dhaka, Bangladesh', degree: 'Master of Business Administration (MBA) — Finance', date: '2019 – 2021' },
  { institution: 'Independent University Bangladesh (IUB)', location: 'Dhaka, Bangladesh', degree: 'Bachelor of Science — Electrical and Electronic Engineering', date: '2012 – 2017' },
]

const SKILLS = parsedCV?.skills?.length ? parsedCV.skills : [
  { category: 'Research Areas',         items: ['Thin-Film Solar Cells','Perovskite Photovoltaics','Numerical Modelling','DFT Simulation'] },
  { category: 'Modelling & Simulation', items: ['Lumerical FDTD','Lumerical CHARGE','Silvaco Atlas','SCAPS-1D','Materials Studio CASTEP'] },
  { category: 'Laboratory Equipment',   items: ['RF Magnetron Sputtering','Spin Coating','Glovebox Operations','Ozone Cleaners'] },
  { category: 'Data & Visualisation',   items: ['VESTA','CrystalMaker','OriginLab','SigmaPlot','ImageJ','SPSS'] },
  { category: 'Software & Programming', items: ['Python','lumapi','LaTeX','Git / GitHub','Adobe Illustrator'] },
]

const AWARDS = parsedCV?.awards?.length ? parsedCV.awards : [
  { title: 'Malaysian International Scholarship (MIS)', description: 'Prestigious national scholarship for postgraduate studies, Government of Malaysia.' },
  { title: 'Best Undergraduate Research',               description: 'Software Defined Radio (SDR), Independent University Bangladesh, 2017.' },
  { title: "The Daily Star Award for Excellence in Education", description: 'Outstanding Performance in Ordinary Level (O Level), 2008–2009.' },
]

// Validate reference quality: reject if any ref has raw tabular & in role field
function refsAreValid(refs) {
  return refs?.length > 0 && refs.every(r =>
    r.name?.length > 3 && !r.role?.includes(' & ') && r.email?.includes('@')
  )
}
const REFS = refsAreValid(parsedCV?.references) ? parsedCV.references : [
  { name: 'Prof. Dr. Mohammad Tariqul Islam', role: 'Professor', dept: 'Dept. of Electrical, Electronic & Systems Engineering', institution: 'Universiti Kebangsaan Malaysia (UKM)', email: 'tariqul@ukm.edu.my' },
  { name: 'Dr. Md Khan Sobayel Bin Rafiq',   role: 'Senior Lecturer & Research Fellow',  dept: 'Solar Energy Research Institute', institution: 'Universiti Kebangsaan Malaysia (UKM)', email: 'sobayel@ukm.edu.my' },
  { name: 'Prof. Dr. Feroz Ahmed',            role: 'Professor', dept: 'Dept. of Electrical and Electronic Engineering', institution: 'Independent University, Bangladesh (IUB)', email: 'fahmed@iub.edu.bd' },
]

const AWARD_ICONS = ['🏅','🏆','🎖️']
</script>

<template>
  <section id="cv" class="section" aria-label="Curriculum Vitae">
    <div class="section-inner">
      <div class="section-header">
        <span class="section-eyebrow">Auto-parsed from CV_2026.tex</span>
        <div class="section-header-line" />
      </div>

      <!-- Header row -->
      <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:16px;margin-bottom:36px;">
        <div>
          <h2 class="section-title" style="margin-bottom:4px;">Curriculum Vitae</h2>
          <p style="font-size:13px;color:var(--text-3);">
            Minhaz Mahmood &nbsp;·&nbsp; p129271@siswa.ukm.edu.my &nbsp;·&nbsp; +(60) 14-682-2820
          </p>
        </div>
        <a href="/CV_2026.pdf" target="_blank" rel="noopener" class="cv-download-btn" style="width:auto;min-width:0;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
          </svg>
          Download PDF
        </a>
      </div>

      <div class="cv-layout">

        <!-- ── LEFT: Timeline ───────────────────────────────────── -->
        <div>

          <!-- Experience -->
          <div class="cv-side-label" style="margin-bottom:16px;">Professional Experience</div>
          <div class="cv-timeline">
            <div
              v-for="(e, i) in EXPERIENCE"
              :key="e.org + e.date"
              class="cv-tl-entry"
              :class="{ current: e.current }"
            >
              <div class="cv-tl-header">
                <div class="cv-tl-org">{{ e.org }}</div>
                <div class="cv-tl-date">{{ e.date }}</div>
              </div>
              <div class="cv-tl-role">{{ e.role }}</div>
              <ul v-if="e.bullets?.length" class="cv-tl-bullets">
                <li v-for="b in e.bullets" :key="b">{{ b }}</li>
              </ul>
            </div>
          </div>

          <!-- Education -->
          <div class="cv-side-label" style="margin-top:32px;margin-bottom:16px;">Education</div>
          <div class="cv-timeline">
            <div
              v-for="(e, i) in EDUCATION"
              :key="e.institution"
              class="cv-tl-entry"
              :class="{ current: i === 0 }"
            >
              <div class="cv-tl-header">
                <div class="cv-tl-org">{{ e.institution }}</div>
                <div class="cv-tl-date">{{ e.date }}</div>
              </div>
              <div class="cv-tl-role" style="color:var(--text-2);">{{ e.degree }}</div>
            </div>
          </div>
          <p style="font-size:12px;color:var(--text-3);padding-left:28px;margin-top:8px;">
            Certification: IELTS Academic — Overall Band 7.5 (2020)
          </p>

        </div>

        <!-- ── RIGHT: Skills · Grants · Awards · References ─────── -->
        <div>

          <!-- Skills -->
          <div class="cv-side-card">
            <div class="cv-side-label">Technical Skills</div>
            <div v-for="sg in SKILLS" :key="sg.category" class="cv-skill-group">
              <h4>{{ sg.category }}</h4>
              <div class="cv-skill-tags">
                <span v-for="item in sg.items" :key="item" class="cv-skill-tag">{{ item }}</span>
              </div>
            </div>
          </div>

          <!-- Research Funding -->
          <div class="cv-side-card">
            <div class="cv-side-label">Research Funding</div>
            <div style="font-size:12.5px;color:var(--text-1);font-weight:500;line-height:1.4;margin-bottom:4px;">
              Comb Structured Wearable Metamaterial With Electrical Conductivity for Health Monitoring
            </div>
            <div style="font-size:11.5px;color:var(--text-3);">
              May 2024 – Present · Role: Graduate Research Assistant
            </div>
          </div>

          <!-- Awards -->
          <div class="cv-side-card">
            <div class="cv-side-label">Awards &amp; Honours</div>
            <div v-for="(a, i) in AWARDS" :key="a.title" class="cv-award-item">
              <span class="cv-award-icon" aria-hidden="true">{{ AWARD_ICONS[i] || '🎗️' }}</span>
              <div>
                <div class="cv-award-title">{{ a.title }}</div>
                <div class="cv-award-desc">{{ a.description }}</div>
              </div>
            </div>
          </div>

          <!-- References -->
          <div class="cv-side-card">
            <div class="cv-side-label">References</div>
            <div v-for="r in REFS" :key="r.email" class="cv-ref-item">
              <div class="cv-ref-name">{{ r.name }}</div>
              <div class="cv-ref-role">{{ r.role }}<br>{{ r.dept }}<br>{{ r.institution }}</div>
              <a :href="`mailto:${r.email}`" class="cv-ref-email">{{ r.email }}</a>
            </div>
          </div>

          <!-- Download CTA -->
          <a href="/CV_2026.pdf" target="_blank" rel="noopener" class="cv-download-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
            </svg>
            Download Full CV (PDF)
          </a>

        </div>
      </div><!-- /cv-layout -->
    </div><!-- /section-inner -->
  </section>
</template>
