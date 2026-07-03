# Research

My work sits at the intersection of **computational electromagnetics** and the **material science of perovskite photovoltaics**. Using Lumerical FDTD alongside SCAPS-1D drift-diffusion device modelling and laboratory thin-film fabrication, I investigate how nanostructure geometry and material composition jointly determine photovoltaic device efficiency — and how bio-inspired design principles can overcome the fundamental limitations of low-mobility absorbers.

## Current Projects

### 1. Bio-Inspired Nano-Architectures for Light Funnelling

<div class="research-card">
<p>Designing biologically-inspired photonic structures — drawing on the light-harvesting geometries found in moth-eye arrays, chloroplast stacking, and cephalopod photoreceptors — to achieve broadband photon convergence and efficient charge collection, even in low-mobility or defect-rich semiconductor absorbers. The goal is to decouple optical path length from physical absorber thickness, enabling high absorption without the drift-length penalty that limits conventional thin-film architectures.</p>
<div class="tech-tags">
  <span class="tech-tag">Lumerical FDTD</span>
  <span class="tech-tag">Optoelectronics</span>
  <span class="tech-tag">Nanophotonics</span>
</div>
</div>

**Status:** In progress — simulation campaign underway

---

### 2. Novel Oxide Electron Transport Layers for Perovskite Solar Cells

<div class="research-card">
<p>Investigating oxide-based ETLs as high-performance, thermally stable replacements for conventional TiO₂ and SnO₂ in perovskite device stacks. Published work covers: <strong>Cu-doped SrTiO₃</strong> (best-in-class ETL; 33 citations), <strong>Sr-doped BaTiO₃</strong> (improved thermal stability), <strong>amorphous BaTiO₃</strong> deposited by low-power RF sputtering, and the Ba(1-x)Sr(x)TiO₃ alloy series. Device performance is predicted by combining Lumerical FDTD optical generation profiles with SCAPS-1D drift-diffusion transport, enabling full J–V and EQE prediction from first principles.</p>
<div class="tech-tags">
  <span class="tech-tag">SCAPS-1D</span>
  <span class="tech-tag">Lumerical FDTD</span>
  <span class="tech-tag">RF Sputtering</span>
  <span class="tech-tag">ETL Engineering</span>
  <span class="tech-tag">Silvaco Atlas</span>
</div>
</div>

**Published:** Solar Energy 2024 (×2), Transactions of Tianjin University 2025, Solar Energy 2026 → [full list](/publications)

---

### 3. Plasmonic Enhancement in Perovskite Solar Cells

<div class="research-card">
<p>Exploiting localised surface plasmon resonances (LSPRs) to boost near-field optical intensity within the perovskite absorber layer. Current work investigates dielectric shells as resonant mode tuners for plasmonic nanoparticles, achieving superior visible-spectrum photon capture (<em>Journal of Materials Chemistry A</em>, 2026). Complementary work on plasmonic bowtie nanoantennas explores integrated virus detection and optical trapping in scattering biological media.</p>
<div class="tech-tags">
  <span class="tech-tag">Lumerical FDTD</span>
  <span class="tech-tag">Plasmonics</span>
  <span class="tech-tag">Nanoantennas</span>
  <span class="tech-tag">J. Mater. Chem. A 2026</span>
</div>
</div>

**Published:** J. Mater. Chem. A 2026, Research Square 2025 (preprint)

---

### 4. Lead-Free Double Perovskites — Cs₂AgBiBr₆

<div class="research-card">
<p>Optimising the lead-free double perovskite Cs₂AgBiBr₆ as a non-toxic absorber, using a combined SCAPS-1D and Lumerical FDTD simulation approach. This work maps the interplay between optical absorption, band alignment, and carrier recombination to identify optimal device architectures that maximise PCE while eliminating lead toxicity.</p>
<div class="tech-tags">
  <span class="tech-tag">SCAPS-1D</span>
  <span class="tech-tag">Lumerical FDTD</span>
  <span class="tech-tag">Lead-Free Perovskites</span>
</div>
</div>

**Published:** Sustainable Energy & Fuels 2024 (17 citations)

---

### 5. Multi-Physics Co-Simulation Pipeline

<div class="research-card">
<p>Bridging optical absorption profiles from Lumerical FDTD with carrier transport in Lumerical CHARGE and HEAT — and with SCAPS-1D drift-diffusion models — via the <code>lumapi</code> Python interface. This pipeline enables full-device performance metrics (J–V curves, EQE, temperature coefficient, stability under illumination stress) to be predicted from first principles without manual data transfer between solvers.</p>
<div class="tech-tags">
  <span class="tech-tag">Lumerical CHARGE</span>
  <span class="tech-tag">Lumerical HEAT</span>
  <span class="tech-tag">lumapi / Python</span>
  <span class="tech-tag">SCAPS-1D</span>
</div>
</div>

---

## Core Governing Equation

The central figure of merit targeted across all projects is the power conversion efficiency (PCE), which unifies competing optical and electronic design objectives:

$$
\text{PCE} = \frac{V_{oc} \cdot J_{sc} \cdot FF}{P_{in}} \times 100\%
$$

where $V_{oc}$ is the open-circuit voltage, $J_{sc}$ the short-circuit current density, $FF$ the fill factor, and $P_{in}$ the incident power density (AM1.5G standard: 100 mW cm⁻²). Maximising PCE requires simultaneously optimising all three sub-quantities — each of which responds to distinct material and structural levers targeted by the simulation campaigns above.

---

## Research Interests

- Finite-difference time-domain (FDTD) electromagnetic modelling
- Perovskite and lead-free double-perovskite device physics
- Oxide ETLs: SrTiO₃, BaTiO₃, Ba(1-x)Sr(x)TiO₃, ZnO composites
- Plasmonic nanostructures and resonant mode engineering
- Bio-inspired nanophotonic light-trapping
- Multi-physics co-simulation (optics ↔ transport ↔ thermal)
- RF magnetron sputtering and thin-film characterisation (XRD, UV-Vis, PL, SEM)
- Wearable metamaterials and EM health-monitoring devices

---

## Affiliation & Supervision

Research is conducted within the **Dept. of Electrical, Electronic & Systems Engineering** and the **Solar Energy Research Institute (SERI)** at Universiti Kebangsaan Malaysia (UKM), under the supervision of **Prof. Dr. Mohammad Tariqul Islam** ([tariqul@ukm.edu.my](mailto:tariqul@ukm.edu.my)), with co-supervision from **Dr. Md Khan Sobayel Bin Rafiq** ([sobayel@ukm.edu.my](mailto:sobayel@ukm.edu.my)).

For collaboration enquiries: [p129271@siswa.ukm.edu.my](mailto:p129271@siswa.ukm.edu.my)
