/**
 * Copy text to the clipboard. Uses the async Clipboard API where the page is a
 * secure context, else the legacy execCommand path. Resolves false when both fail,
 * so callers can show the text for manual copying.
 */
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (error) {
      console.warn('Clipboard API refused the write; trying the fallback.', error)
    }
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  try {
    return document.execCommand('copy')
  } catch (error) {
    console.warn('Copy fallback failed.', error)
    return false
  } finally {
    area.remove()
  }
}
