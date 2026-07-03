<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useCounter } from '../composables/useCounter'

// ── Canvas: HiDPI-aware EM-wave + particle network ─────────────────────────
const canvasRef = ref(null)
let cleanupCanvas = null

function startCanvas(canvas) {
  const ctx = canvas.getContext('2d')
  let raf = null
  let t = 0
  let W = 0, H = 0   // logical CSS pixel dimensions used for all drawing
  const P = []

  function resize() {
    const dpr = window.devicePixelRatio || 1
    W = canvas.offsetWidth
    H = canvas.offsetHeight
    // Physical pixel resolution scaled for Retina/HiDPI
    canvas.width  = W * dpr
    canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0) // replaces ctx.scale — avoids drift on repeated resize

    // Remap existing particles proportionally instead of destroying them
    if (P.length === 0) {
      for (let i = 0; i < 55; i++) {
        P.push({
          x:  Math.random() * W,
          y:  Math.random() * H,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r:  Math.random() * 1.4 + 0.4,
        })
      }
    } else {
      // Scale positions to new dimensions
      const scaleX = W / (P._prevW || W)
      const scaleY = H / (P._prevH || H)
      for (const p of P) { p.x *= scaleX; p.y *= scaleY }
    }
    P._prevW = W
    P._prevH = H
  }

  resize()
  window.addEventListener('resize', resize)

  // Stop the RAF loop if the canvas is invisible (reduced-motion CSS hides it)
  function isVisible() {
    return canvas.offsetParent !== null || canvas.style.display !== 'none'
  }

  function frame() {
    // Respect prefers-reduced-motion: the CSS sets display:none on .hero-canvas
    if (!isVisible()) { raf = requestAnimationFrame(frame); return }

    ctx.clearRect(0, 0, W, H)

    // EM sine waves (3 layered frequencies)
    for (let w = 0; w < 3; w++) {
      ctx.beginPath()
      ctx.strokeStyle = `rgba(47,129,247,${0.065 - w * 0.018})`
      ctx.lineWidth   = 1.5 - w * 0.35
      for (let x = 0; x <= W; x += 2) {
        const amp = H * (0.13 - w * 0.026)
        const y   = H * 0.5 + Math.sin((x / 70) - t * 0.007 + w * 1.1) * amp
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    // Gold accent wave (perovskite absorption edge ~590 nm → gold tint)
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(227,162,26,0.045)'
    ctx.lineWidth = 1
    for (let x = 0; x <= W; x += 2) {
      const y = H * 0.5 + Math.sin((x / 52) + t * 0.009 + 2.5) * H * 0.072
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()

    // Particles
    for (const p of P) {
      p.x = (p.x + p.vx + W) % W
      p.y = (p.y + p.vy + H) % H
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(47,129,247,0.45)'
      ctx.fill()
    }

    // Proximity connection lines
    for (let i = 0; i < P.length - 1; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y
        const d  = Math.hypot(dx, dy)
        if (d < 110) {
          ctx.beginPath()
          ctx.strokeStyle = `rgba(47,129,247,${0.18 * (1 - d / 110)})`
          ctx.lineWidth = 0.5
          ctx.moveTo(P[i].x, P[i].y)
          ctx.lineTo(P[j].x, P[j].y)
          ctx.stroke()
        }
      }
    }

    t++
    raf = requestAnimationFrame(frame)
  }

  frame()
  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
  }
}

// ── Typewriter effect ─────────────────────────────────────────────────────
const roles = [
  'Computational Electromagnetics',
  'Perovskite Photovoltaics',
  'FDTD Simulation',
  'Nanophotonics',
]
const displayRole = ref('')
let roleIdx = 0, charIdx = 0, deleting = false, typeTimer = null

function typeStep() {
  const target = roles[roleIdx]
  if (!deleting) {
    charIdx++
    displayRole.value = target.slice(0, charIdx)
    if (charIdx >= target.length) {
      deleting = true
      typeTimer = setTimeout(typeStep, 2200)
      return
    }
    typeTimer = setTimeout(typeStep, 75)
  } else {
    charIdx--
    displayRole.value = target.slice(0, charIdx)
    if (charIdx <= 0) {
      deleting = false
      roleIdx  = (roleIdx + 1) % roles.length
      typeTimer = setTimeout(typeStep, 350)
    } else {
      typeTimer = setTimeout(typeStep, 38)
    }
  }
}

// ── Animated stat counters ────────────────────────────────────────────────
const { count: cPapers,    start: startPapers    } = useCounter(10, 1400)
const { count: cCitations, start: startCitations } = useCounter(67, 1800)
const { count: cHIndex,    start: startHIndex    } = useCounter(4,  1200)

const stats = [
  { label: 'Publications', count: cPapers    },
  { label: 'Citations',    count: cCitations },
  { label: 'h-index',      count: cHIndex    },
]

// ── Social links (shown in hero on mobile where sidebar is hidden) ─────────
const socials = [
  { label: 'Scholar',      url: 'https://scholar.google.com/citations?hl=en&user=yMHoydQAAAAJ',  path: 'M5.242 13.769L0 9.5 12 0l12 9.5-5.242 4.269C17.548 11.249 14.978 9.5 12 9.5c-2.977 0-5.548 1.748-6.758 4.269zM12 10a7 7 0 1 0 0 14 7 7 0 0 0 0-14z' },
  { label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Minhaz-Mahmood',            path: 'M19.586 0c-.818 0-1.508.19-2.073.565-.563.377-.97.936-1.213 1.68a3.193 3.193 0 0 0-.112.437 8.365 8.365 0 0 0-.079.53 9 9 0 0 0-.05.727c-.01.282-.013.621-.013 1.016a31.121 31.121 0 0 0 .015 1.017 9 9 0 0 0 .05.727 7.946 7.946 0 0 0 .079.53 3.32 3.32 0 0 0 .112.438c.244.743.65 1.303 1.213 1.68.565.375 1.255.565 2.073.565.608 0 1.29-.144 2.048-.435l.082 1.64a6.727 6.727 0 0 1-2.13.344c-1.254 0-2.294-.3-3.12-.9-.827-.6-1.408-1.446-1.742-2.543a7.547 7.547 0 0 1-.146-.703l-.086-.685a20.9 20.9 0 0 1-.047-1.03c-.005-.36-.008-.73-.008-1.11 0-.38.003-.75.008-1.11.005-.36.02-.683.047-1.03l.086-.685c.038-.25.087-.484.146-.703.334-1.097.915-1.943 1.742-2.543.826-.6 1.866-.9 3.12-.9.734 0 1.434.11 2.104.33l-.101 1.618c-.63-.228-1.284-.343-1.973-.343zm-9.15.06h3.47c2.222 0 3.814.892 3.814 2.952 0 1.505-.796 2.557-1.98 2.98l2.302 4.106H16.1l-2.09-3.815H12.77V10.1H10.43V.06zm2.323 1.672v3.29h1.312c1.19 0 1.825-.618 1.825-1.668 0-.99-.67-1.622-1.825-1.622h-1.312z' },
  { label: 'ORCID',        url: 'https://orcid.org/0009-0000-8116-424X',                          path: 'M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z' },
  { label: 'LinkedIn',     url: 'https://www.linkedin.com/in/minhaz-mahmood-a5a9a7171/',          path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
  { label: 'GitHub',       url: 'https://github.com/minhaz-mahmood',                              path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12' },
]

function scrollTo(id) {
  const container = document.getElementById('scroll-root')
  const target    = document.getElementById(id)
  if (container && target) {
    container.scrollTo({ top: target.offsetTop, behavior: 'smooth' })
  }
}

onMounted(() => {
  if (canvasRef.value) cleanupCanvas = startCanvas(canvasRef.value)
  typeTimer = setTimeout(typeStep, 600)
  setTimeout(() => { startPapers(); startCitations(); startHIndex() }, 300)
})

onBeforeUnmount(() => {
  cleanupCanvas?.()
  clearTimeout(typeTimer)
})
</script>

<template>
  <section id="home" class="section" aria-label="Introduction">
    <canvas ref="canvasRef" class="hero-canvas" aria-hidden="true" />

    <div class="hero-content">
      <div class="hero-badge">
        PhD Candidate · Universiti Kebangsaan Malaysia (UKM)
      </div>

      <h1 class="hero-name">
        Minhaz <em>Mahmood</em>
      </h1>

      <p class="hero-role-wrap" aria-live="polite">
        <span class="hero-role-prefix">Research in&nbsp;</span>
        <span class="hero-role-text">{{ displayRole }}</span>
        <span class="hero-cursor" aria-hidden="true" />
      </p>

      <div class="hero-stats" role="list">
        <div v-for="s in stats" :key="s.label" class="stat-card" role="listitem">
          <div class="stat-value">{{ s.count }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>

      <div class="hero-actions">
        <button class="btn btn-primary" @click="scrollTo('publications')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 14H8v-2h8v2zm0-4H8v-2h8v2zm-3-4H8V6h5v2z"/>
          </svg>
          View Publications
        </button>
        <a href="/CV_2026.pdf" target="_blank" rel="noopener" class="btn btn-ghost">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
          </svg>
          Download CV
        </a>
        <a href="mailto:p129271@siswa.ukm.edu.my" class="btn btn-ghost">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/>
          </svg>
          Get in Touch
        </a>
      </div>

      <!-- Mobile social strip — visible only when sidebar is hidden (≤768px) -->
      <div class="hero-mobile-socials" aria-label="Social profiles">
        <a
          v-for="s in socials"
          :key="s.label"
          :href="s.url"
          :aria-label="s.label"
          class="hero-social-btn"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path :d="s.path" />
          </svg>
        </a>
      </div>
    </div>

    <div class="hero-scroll-hint" aria-hidden="true">
      <svg class="scroll-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="6 9 12 15 18 9"/>
      </svg>
      Scroll
    </div>
  </section>
</template>
