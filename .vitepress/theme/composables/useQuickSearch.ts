import { ref } from 'vue'

const isOpen = ref(false)

export function useQuickSearch() {
  return {
    isOpen,
    open: () => { isOpen.value = true },
    close: () => { isOpen.value = false },
  }
}
