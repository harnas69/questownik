import { useCallback, useEffect, useState } from 'react'
import {
  EMPTY_FINGERPRINT,
  clearDraft,
  draftKey,
  fingerprint,
  loadDraft,
  saveDraft,
} from '../../lib/draft'
import type { Draft, DraftData } from '../../lib/draft'

interface Args {
  uid: string
  editing: boolean
  templateId: string | null
  data: DraftData
  dirty: boolean
  saved: boolean
}

// Szkic niezapisanej trasy: autozapis (około sekundy po ostatniej zmianie) i propozycja
// przywrócenia. Gdy czeka starszy szkic, nie nadpisujemy go.
export function useEditorDraft({ uid, editing, templateId, data, dirty, saved }: Args) {
  const storageKey = draftKey(uid, templateId)
  const { title, points, allowManual } = data

  const [offer, setOffer] = useState<Draft | null>(() => {
    if (editing) return null // przy edycji istniejącej trasy szkic sprawdzamy po jej wczytaniu
    const d = loadDraft(draftKey(uid, null))
    return d && fingerprint(d) !== EMPTY_FINGERPRINT ? d : null
  })

  useEffect(() => {
    if (!dirty || offer || saved) return
    const t = window.setTimeout(() => {
      saveDraft(storageKey, { title, points, allowManual })
    }, 1000)
    return () => window.clearTimeout(t)
  }, [dirty, offer, saved, storageKey, title, points, allowManual])

  // Po wczytaniu zapisanej trasy: szkic różny od niej jest proponowany, identyczny jest kasowany
  const offerAfterLoad = useCallback((key: string, base: string) => {
    const d = loadDraft(key)
    if (d && fingerprint(d) !== base) setOffer(d)
    else if (d) clearDraft(key)
  }, [])

  const accept = (): Draft | null => {
    const d = offer
    setOffer(null)
    return d
  }

  const discard = () => {
    clearDraft(storageKey)
    setOffer(null)
  }

  const clear = () => clearDraft(storageKey)

  return { storageKey, offer, offerAfterLoad, accept, discard, clear }
}