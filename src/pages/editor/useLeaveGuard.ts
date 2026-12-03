import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router-dom'
import { useConfirm } from '../../lib/confirm'
import { saveDraft } from '../../lib/draft'
import type { Draft, DraftData } from '../../lib/draft'

interface Args {
  dirty: boolean
  offer: Draft | null
  storageKey: string
  data: DraftData
}

// Niezapisane zmiany: ostrzeżenie przy zamykaniu karty oraz pytanie przy przejściu na inną stronę
// aplikacji (link, przycisk Wstecz). Przed pytaniem szkic jest zapisywany od razu.
export function useLeaveGuard({ dirty, offer, storageKey, data }: Args) {
  const askConfirm = useConfirm()

  // Najnowsze wartości dla obsługi blokady nawigacji
  const latest = useRef({ storageKey, data, dirty, offer })
  useEffect(() => {
    latest.current = { storageKey, data, dirty, offer }
  })

  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname
  )
  const confirming = useRef(false)

  useEffect(() => {
    if (blocker.state !== 'blocked' || confirming.current) return
    confirming.current = true
    const { proceed, reset } = blocker
    const cur = latest.current
    // Zapis bez czekania na debounce, żeby ostatnie zmiany nie przepadły
    const draftSaved = cur.dirty && !cur.offer ? saveDraft(cur.storageKey, cur.data) : false
    void askConfirm({
      title: 'Opuścić edytor?',
      message: draftSaved
        ? 'Masz niezapisane zmiany w trasie. Zachowaliśmy je jako szkic na tym urządzeniu: gdy wrócisz do edytora, zaproponujemy ich przywrócenie.'
        : 'Masz niezapisane zmiany w trasie. Po wyjściu zostaną utracone.',
      confirmLabel: 'Wyjdź z edytora',
      cancelLabel: 'Zostań w edytorze',
      danger: !draftSaved,
    }).then((ok) => {
      confirming.current = false
      if (ok) proceed()
      else reset()
    })
  }, [blocker, askConfirm])
}