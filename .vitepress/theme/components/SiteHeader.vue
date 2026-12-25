<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { withBase } from 'vitepress'
import ThemeToggle from './ThemeToggle.vue'
import { NAV_ITEMS } from '../data/navigation'
import { PRIMARY_CV, PROFILE } from '../data/profile'
import { useScroll } from '../composables/useScroll'
import { useQuickSearch } from '../composables/useQuickSearch'
import { pathForSection, scrollToSection, type SectionId } from '../utils/sectionNavigation'

const activeSection = inject<Ref<SectionId>>('activeSection')
const { scrollY, progress } = useScroll()
const { open: openSearch } = useQuickSearch()

const isScrolled = computed(() => scrollY.value > 8)
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const menuPanel = ref<HTMLElement | null>(null)
const shortcut = ref('Ctrl K')

function navigate(event: MouseEvent, sectionId: SectionId) {
  // Keep normal behaviour for new-tab / modified clicks.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  const target = document.getElementById(sectionId)
  if (!target) return
  event.preventDefault()
  closeMenu(false)
  scrollToSection(sectionId)
}

function toggleMenu() {
  menuOpen.value ? closeMenu() : openMenu()
}

async function openMenu() {
  menuOpen.value = true
  await nextTick()
  menuPanel.value?.querySelector<HTMLElement>('a')?.focus()
}

function closeMenu(returnFocus = true) {
  if (!menuOpen.value) return
  menuOpen.value = false
  if (returnFocus) menuButton.value?.focus()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && menuOpen.value) closeMenu()
}

function onPointerDown(event: PointerEvent) {
  if (!menuOpen.value) return
  const target = event.target as Node
  if (menuPanel.value?.contains(target) || menuButton.value?.contains(target)) return
  closeMenu(false)
}

const desktop = typeof window !== 'undefined' ? window.matchMedia('(min-width: 721px)') : null
const onBreakpoint = (event: MediaQueryListEvent) => { if (event.matches) closeMenu(false) }

watch(menuOpen, (open) => document.documentElement.classList.toggle('menu-open', open))

onMounted(() => {
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) shortcut.value = '⌘K'
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onPointerDown)
  desktop?.addEventListener('change', onBreakpoint)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onPointerDown)
  desktop?.removeEventListener('change', onBreakpoint)
  document.documentElement.classList.remove('menu-open')
})
</script>

<template>
  <header class="site-header" :class="{ 'is-scrolled': isScrolled || menuOpen }">
    <div class="site-header-inner">
      <a class="site-brand" :href="withBase('/')" @click="navigate($event, 'home')">
        <span class="site-brand-mark" aria-hidden="true">{{ PROFILE.name.split(' ').map((part) => part[0]).slice(0, 2).join('') }}</span>
        <span class="site-brand-text">
          <span class="site-brand-name">{{ PROFILE.name }}</span>
          <span class="site-brand-role">{{ PROFILE.shortAffiliationLine }}</span>
        </span>
      </a>

      <nav class="site-nav" aria-label="Sections">
        <a
          v-for="item in NAV_ITEMS"
          :key="item.id"
          :href="pathForSection(item.id)"
          class="site-nav-link"
          :class="{ active: activeSection === item.id }"
          :aria-current="activeSection === item.id ? 'location' : undefined"
          @click="navigate($event, item.id)"
        >{{ item.label }}</a>
      </nav>

      <div class="site-tools">
        <button type="button" class="search-trigger" aria-label="Search the site" aria-haspopup="dialog" @click="openSearch">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <span class="search-trigger-label">Search</span>
          <kbd class="search-trigger-kbd">{{ shortcut }}</kbd>
        </button>
        <ThemeToggle />
        <button
          ref="menuButton"
          type="button"
          class="menu-button"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
          @click="toggleMenu"
        >
          <span class="menu-icon" :class="{ open: menuOpen }" aria-hidden="true"><span /><span /><span /></span>
        </button>
      </div>
    </div>

    <div id="mobile-menu" ref="menuPanel" class="mobile-menu" :class="{ open: menuOpen }" :inert="!menuOpen || undefined">
      <nav aria-label="Sections (mobile)">
        <a
          v-for="item in NAV_ITEMS"
          :key="item.id"
          :href="pathForSection(item.id)"
          class="mobile-menu-link"
          :class="{ active: activeSection === item.id }"
          :aria-current="activeSection === item.id ? 'location' : undefined"
          @click="navigate($event, item.id)"
        >{{ item.label }}</a>
      </nav>
      <a v-if="PRIMARY_CV" class="button mobile-menu-cv" :href="PRIMARY_CV.href" target="_blank" rel="noopener">Download CV (PDF)</a>
    </div>

    <div class="reading-progress" aria-hidden="true" :style="{ transform: `scaleX(${progress})` }" />
  </header>
</template>
