import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

export type ThemeName = 'dark' | 'light'

const STORAGE_KEY = 'academic-portfolio-theme'
const THEME_COLORS: Record<ThemeName, string> = {
  dark: '#14161a',
  light: '#fbfaf7',
}

const theme = ref<ThemeName>('light')
const hasMounted = ref(false)

let mediaQuery: MediaQueryList | null = null
let subscriberCount = 0
let mediaListener: ((event: MediaQueryListEvent) => void) | null = null

function getStoredTheme() {
  if (typeof window === 'undefined') return null

  const storedTheme = window.localStorage.getItem(STORAGE_KEY)
  return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : null
}

function updateThemeColor(nextTheme: ThemeName) {
  if (typeof document === 'undefined') return

  let meta = document.head.querySelector('meta[name="theme-color"][data-dynamic-theme-color]') as HTMLMetaElement | null
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.dataset.dynamicThemeColor = 'true'
    document.head.appendChild(meta)
  }

  meta.content = THEME_COLORS[nextTheme]
}

function applyTheme(nextTheme: ThemeName) {
  theme.value = nextTheme

  if (typeof document === 'undefined') return

  document.documentElement.dataset.theme = nextTheme
  document.documentElement.style.colorScheme = nextTheme
  updateThemeColor(nextTheme)
}

function resolveThemePreference() {
  const storedTheme = getStoredTheme()
  if (storedTheme) return storedTheme
  return mediaQuery?.matches ? 'dark' : 'light'
}

function ensureThemeListener() {
  if (hasMounted.value || typeof window === 'undefined') return

  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaListener = (event: MediaQueryListEvent) => {
    if (getStoredTheme()) return
    applyTheme(event.matches ? 'dark' : 'light')
  }

  mediaQuery.addEventListener('change', mediaListener)
  applyTheme(resolveThemePreference())
  hasMounted.value = true
}

function cleanupThemeListener() {
  if (!hasMounted.value || mediaQuery === null || mediaListener === null) return
  mediaQuery.removeEventListener('change', mediaListener)
  mediaQuery = null
  mediaListener = null
  hasMounted.value = false
}

export function useTheme() {
  onMounted(() => {
    subscriberCount += 1
    ensureThemeListener()
    applyTheme(resolveThemePreference())
  })

  onBeforeUnmount(() => {
    subscriberCount = Math.max(0, subscriberCount - 1)
    if (subscriberCount === 0) cleanupThemeListener()
  })

  function setTheme(nextTheme: ThemeName, persist = true) {
    if (typeof window !== 'undefined' && persist) {
      window.localStorage.setItem(STORAGE_KEY, nextTheme)
    }
    applyTheme(nextTheme)
  }

  function toggleTheme() {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return {
    theme,
    isDark: computed(() => theme.value === 'dark'),
    toggleTheme,
    setTheme,
  }
}
