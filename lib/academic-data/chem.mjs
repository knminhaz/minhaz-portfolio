// Render chemical formulas such as BaTiO3, Cs2AgBiBr6 or Ba1-xSrxTiO3 with <sub> tags.
// The input is HTML-escaped first, so the result is safe to inject with v-html.

const FORMULA_TOKEN = /^(?:[A-Z][a-z]?(?:\d+(?:-[xy])?|[xy])?){2,}$/
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPES[character])
}

export function isFormula(token) {
  return FORMULA_TOKEN.test(token) && /\d/.test(token) && (token.match(/[A-Z]/g) ?? []).length >= 2
}

function subscriptFormula(token) {
  return token
    .replace(/(\d+(?:-[xy])?)/g, '<sub>$1</sub>')
    .replace(/([A-Z][a-z]?)([xy])(?=[A-Z<]|$)/g, '$1<sub>$2</sub>')
}

export function formatChem(text) {
  // Hyphens stay inside a token only for variable stoichiometry (Ba1-xSrxTiO3); "BaTiO3-based" splits.
  return escapeHtml(text).replace(/[A-Za-z0-9]+(?:-[xy](?=[A-Z])[A-Za-z0-9]*)*/g, (token) =>
    isFormula(token) ? subscriptFormula(token) : token,
  )
}
