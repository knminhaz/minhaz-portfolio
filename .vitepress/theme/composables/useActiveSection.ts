import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Scroll-spy over window scrolling: the active section is the last one whose
 * top has passed a line just below the sticky header.
 */
export function useActiveSection<T extends string>(sectionIds: readonly T[], offset = 120) {
  const activeSection = ref<T>(sectionIds[0])
  let frame = 0

  function update() {
    frame = 0
    let current = sectionIds[0]
    for (const id of sectionIds) {
      const element = document.getElementById(id)
      if (element && element.getBoundingClientRect().top - offset <= 0) current = id
    }
    // At the very bottom the last section is active even if it is short.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sectionIds[sectionIds.length - 1]
    }
    activeSection.value = current
  }

  function onScroll() {
    if (!frame) frame = window.requestAnimationFrame(update)
  }

  onMounted(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    update()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    if (frame) window.cancelAnimationFrame(frame)
  })

  return { activeSection }
}
