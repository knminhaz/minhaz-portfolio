<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
// @ts-ignore
import cvData from 'virtual:cv-data'
import profileImage from '../../../assets/profile.jpg'
import { buildSocialLinks } from '../data/socials'
import { CV_DOWNLOAD_PATH } from '../data/site'
import { PUBLICATION_METRICS } from '../data/publications'
import { useCounter } from '../composables/useCounter'
import { scrollToSection } from '../utils/sectionNavigation'

const header = cvData.header
const canvasRef = ref<HTMLCanvasElement | null>(null)
const displayRole = ref('')

let cleanupCanvas: (() => void) | null = null
let typeTimer: ReturnType<typeof setTimeout> | null = null
let visibilityHandler: (() => void) | null = null

function createCanvasAnimation(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return null

  let animationFrame: number | null = null
  let tick = 0
  let width = 0
  let height = 0
  let running = false
  let primaryRgb = '47, 129, 247'
  let secondaryRgb = '227, 162, 26'
  let themeObserver: MutationObserver | null = null
  const particles: Array<{ x: number; y: number; vx: number; vy: number; r: number }> = []
  let previousWidth = 0
  let previousHeight = 0

  function updatePalette() {
    const rootStyle = getComputedStyle(document.documentElement)
    primaryRgb = rootStyle.getPropertyValue('--color-accent-primary-rgb').trim() || primaryRgb
    secondaryRgb = rootStyle.getPropertyValue('--color-accent-secondary-rgb').trim() || secondaryRgb
  }

  function resize() {
    const devicePixelRatio = window.devicePixelRatio || 1
    width = canvas.offsetWidth
    height = canvas.offsetHeight
    canvas.width = width * devicePixelRatio
    canvas.height = height * devicePixelRatio
    context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)

    if (particles.length === 0) {
      for (let index = 0; index < 55; index += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.4 + 0.4,
        })
      }
    } else if (previousWidth && previousHeight) {
      const scaleX = width / previousWidth
      const scaleY = height / previousHeight
      for (const particle of particles) {
        particle.x *= scaleX
        particle.y *= scaleY
      }
    }

    previousWidth = width
    previousHeight = height
  }

  function frame() {
    if (!running) return

    context.clearRect(0, 0, width, height)

    for (let wave = 0; wave < 3; wave += 1) {
      context.beginPath()
      context.strokeStyle = `rgba(${primaryRgb}, ${0.065 - wave * 0.018})`
      context.lineWidth = 1.5 - wave * 0.35

      for (let x = 0; x <= width; x += 2) {
        const amplitude = height * (0.13 - wave * 0.026)
        const y = height * 0.5 + Math.sin((x / 70) - tick * 0.007 + wave * 1.1) * amplitude
        if (x === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }

      context.stroke()
    }

    context.beginPath()
    context.strokeStyle = `rgba(${secondaryRgb}, 0.045)`
    context.lineWidth = 1
    for (let x = 0; x <= width; x += 2) {
      const y = height * 0.5 + Math.sin((x / 52) + tick * 0.009 + 2.5) * height * 0.072
      if (x === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.stroke()

    for (const particle of particles) {
      particle.x = (particle.x + particle.vx + width) % width
      particle.y = (particle.y + particle.vy + height) % height
      context.beginPath()
      context.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2)
      context.fillStyle = `rgba(${primaryRgb}, 0.45)`
      context.fill()
    }

    for (let index = 0; index < particles.length - 1; index += 1) {
      for (let innerIndex = index + 1; innerIndex < particles.length; innerIndex += 1) {
        const dx = particles[index].x - particles[innerIndex].x
        const dy = particles[index].y - particles[innerIndex].y
        const distance = Math.hypot(dx, dy)
        if (distance >= 110) continue

        context.beginPath()
        context.strokeStyle = `rgba(${primaryRgb}, ${0.18 * (1 - distance / 110)})`
        context.lineWidth = 0.5
        context.moveTo(particles[index].x, particles[index].y)
        context.lineTo(particles[innerIndex].x, particles[innerIndex].y)
        context.stroke()
      }
    }

    tick += 1
    animationFrame = requestAnimationFrame(frame)
  }

  function start() {
    if (running) return
    running = true
    frame()
  }

  function stop() {
    running = false
    if (animationFrame !== null) cancelAnimationFrame(animationFrame)
    animationFrame = null
  }

  updatePalette()
  resize()

  themeObserver = new MutationObserver(updatePalette)
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'style'],
  })

  window.addEventListener('resize', resize)

  return {
    start,
    stop,
    destroy() {
      stop()
      themeObserver?.disconnect()
      window.removeEventListener('resize', resize)
    },
  }
}

const roles = [
  'Computational Electromagnetics',
  'Perovskite Photovoltaics',
  'FDTD Simulation',
  'Nanophotonics',
]

let roleIndex = 0
let characterIndex = 0
let deleting = false

function clearTypeTimer() {
  if (!typeTimer) return
  clearTimeout(typeTimer)
  typeTimer = null
}

function typeStep() {
  const target = roles[roleIndex]

  if (!deleting) {
    characterIndex += 1
    displayRole.value = target.slice(0, characterIndex)
    if (characterIndex >= target.length) {
      deleting = true
      typeTimer = setTimeout(typeStep, 2200)
      return
    }
    typeTimer = setTimeout(typeStep, 75)
    return
  }

  characterIndex -= 1
  displayRole.value = target.slice(0, characterIndex)
  if (characterIndex <= 0) {
    deleting = false
    roleIndex = (roleIndex + 1) % roles.length
    typeTimer = setTimeout(typeStep, 350)
  } else {
    typeTimer = setTimeout(typeStep, 38)
  }
}

const { count: paperCount, start: startPaperCount } = useCounter(PUBLICATION_METRICS.total, 1400)
const { count: citationCount, start: startCitationCount } = useCounter(PUBLICATION_METRICS.totalCitations, 1800)
const { count: hIndexCount, start: startHIndexCount } = useCounter(PUBLICATION_METRICS.hIndex, 1200)

const stats = [
  { label: 'Publications', count: paperCount },
  { label: 'Citations', count: citationCount },
  { label: 'h-index', count: hIndexCount },
]

const socials = computed(() => buildSocialLinks([
  ...header.links,
  { label: 'GitHub', url: 'https://github.com/minhaz-mahmood' },
]))

onMounted(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvasAnimation = canvasRef.value && !prefersReducedMotion ? createCanvasAnimation(canvasRef.value) : null

  cleanupCanvas = () => canvasAnimation?.destroy()

  if (canvasAnimation && !document.hidden) {
    canvasAnimation.start()
  }

  displayRole.value = roles[0]
  if (!prefersReducedMotion && !document.hidden) {
    typeTimer = setTimeout(typeStep, 600)
  }

  visibilityHandler = () => {
    if (document.hidden) {
      canvasAnimation?.stop()
      clearTypeTimer()
      return
    }

    canvasAnimation?.start()
    if (!prefersReducedMotion && typeTimer === null) {
      typeTimer = setTimeout(typeStep, 300)
    }
  }

  document.addEventListener('visibilitychange', visibilityHandler)

  setTimeout(() => {
    startPaperCount()
    startCitationCount()
    startHIndexCount()
  }, 300)
})

onBeforeUnmount(() => {
  cleanupCanvas?.()
  clearTypeTimer()
  if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler)
})
</script>

<template>
  <section id="home" class="section" aria-label="Introduction">
    <canvas ref="canvasRef" class="hero-canvas" aria-hidden="true" />

    <div class="hero-content">
      <div class="hero-layout">
        <div class="hero-copy-column">
          <div class="hero-badge">
            PhD Candidate | Universiti Kebangsaan Malaysia (UKM)
          </div>

          <div class="hero-name-row">
            <figure class="hero-profile-frame" aria-hidden="true">
              <div class="hero-profile-ring">
                <img
                  :src="profileImage"
                  :alt="`Portrait of ${header.name}`"
                  class="hero-profile-image"
                  loading="eager"
                  decoding="async"
                />
              </div>
            </figure>

            <h1 class="hero-name">
              {{ header.name.split(' ')[0] }} <em>{{ header.name.split(' ').slice(1).join(' ') }}</em>
            </h1>
          </div>

          <p class="hero-role-wrap" aria-live="polite">
            <span class="hero-role-prefix">Research in</span>
            <span class="hero-role-text">{{ displayRole }}</span>
            <span class="hero-cursor" aria-hidden="true" />
          </p>

          <p class="hero-summary">
            Bridging electromagnetic simulation, nanophotonic light management, and transport-layer
            engineering to improve perovskite device efficiency and thermal stability.
          </p>

          <div class="hero-stats" role="list">
            <div v-for="stat in stats" :key="stat.label" class="stat-card" role="listitem">
              <div class="stat-value">{{ stat.count }}</div>
              <div class="stat-label">{{ stat.label }}</div>
            </div>
          </div>

          <div class="hero-actions">
            <button class="btn btn-primary" @click="scrollToSection('publications')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 14H8v-2h8v2zm0-4H8v-2h8v2zm-3-4H8V6h5v2z"/>
              </svg>
              View Publications
            </button>
            <a :href="CV_DOWNLOAD_PATH" target="_blank" rel="noopener" class="btn btn-ghost">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
              </svg>
              Download CV PDF
            </a>
            <a :href="`mailto:${header.email}`" class="btn btn-ghost">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/>
              </svg>
              Get in Touch
            </a>
          </div>

          <div class="hero-mobile-socials" aria-label="Social profiles">
            <a
              v-for="social in socials"
              :key="social.label"
              :href="social.url"
              :aria-label="social.label"
              class="hero-social-btn"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path :d="social.path" />
              </svg>
            </a>
          </div>
        </div>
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
