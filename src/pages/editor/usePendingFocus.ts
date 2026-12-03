import { useCallback, useEffect, useRef, useState } from 'react'

// Ustawia fokus na elemencie o podanym id, gdy tylko pojawi się w drzewie
// (np. po rozwinięciu panelu punktu). Próbuje przez 2 sekundy.
export function usePendingFocus() {
  const pending = useRef<{ id: string; until: number } | null>(null)
  const [, rerender] = useState(0)

  useEffect(() => {
    const p = pending.current
    if (!p) return
    const el = document.getElementById(p.id)
    if (el) {
      pending.current = null
      el.focus()
      el.scrollIntoView({ block: 'center' })
    } else if (Date.now() > p.until) {
      pending.current = null
    }
  })

  return useCallback((id: string) => {
    pending.current = { id, until: Date.now() + 2000 }
    rerender((n) => n + 1) // wymusza render, także gdy nic innego się nie zmieniło
  }, [])
}