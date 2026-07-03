import { ref, onMounted, onBeforeUnmount } from 'vue'

export function useActiveSection(sectionIds: string[]) {
  const activeSection = ref(sectionIds[0])

  // Persistent ratio store — survives between callback batches.
  // IntersectionObserver only delivers CHANGED entries per callback;
  // we need to remember the last known ratio for every section to always
  // pick the one with the highest visibility.
  const ratios = new Map<string, number>(sectionIds.map(id => [id, 0]))
  ratios.set(sectionIds[0], 1) // hero starts fully visible

  let observer: IntersectionObserver | null = null

  onMounted(() => {
    // Root = the scroll container (parent of the first section)
    const firstEl = document.getElementById(sectionIds[0])
    const root = firstEl?.parentElement ?? null

    observer = new IntersectionObserver(
      (entries) => {
        // Update only the entries that changed
        for (const e of entries) {
          if (e.target.id) ratios.set(e.target.id, e.intersectionRatio)
        }

        // Pick section with highest current ratio
        let best = -1
        let bestId = activeSection.value
        for (const [id, ratio] of ratios) {
          if (ratio > best) { best = ratio; bestId = id }
        }
        // Only commit if at least 10% visible to avoid ghost activations
        if (best >= 0.1) activeSection.value = bestId
      },
      { root, threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }
    )

    for (const id of sectionIds) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
  })

  onBeforeUnmount(() => observer?.disconnect())

  return { activeSection }
}
