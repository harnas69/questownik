// Kod punktu to 10 znaków szesnastkowych (0-9, A-F), np. A3F92C7B1E.
export function extractToken(input: string): string | null {
  const t = input.trim()
  const fromLink = t.match(/[#?&]qr=([0-9A-Fa-f]{10})(?![0-9A-Fa-f])/)?.[1]
  if (fromLink) return fromLink.toUpperCase()
  // Kod wpisany ręcznie: odstępy i myślniki ignorujemy
  const compact = t.replace(/[\s-]/g, '')
  return /^[0-9A-Fa-f]{10}$/.test(compact) ? compact.toUpperCase() : null
}

export function formatToken(token: string): string {
  return `${token.slice(0, 5)} ${token.slice(5)}`
}