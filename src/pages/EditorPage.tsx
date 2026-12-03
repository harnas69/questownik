import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DraftBanner from './editor/DraftBanner'
import EditorDesktop from './editor/EditorDesktop'
import EditorLoadFailure from './editor/EditorLoadFailure'
import EditorMap from './editor/EditorMap'
import EditorMobile from './editor/EditorMobile'
import SavedScreen from './editor/SavedScreen'
import { downloadRouteJson } from './editor/routeFile'
import { useEditorDraft } from './editor/useEditorDraft'
import { useEditorPoints } from './editor/useEditorPoints'
import { useLeaveGuard } from './editor/useLeaveGuard'
import { usePendingFocus } from './editor/usePendingFocus'
import { PageSkeleton } from '../components/Skeleton'
import { accountErrorMessage, getTemplate, launchGame, saveTemplate } from '../lib/accountApi'
import { useAuth } from '../lib/auth'
import { EMPTY_FINGERPRINT, draftKey, fingerprint } from '../lib/draft'
import { logError } from '../lib/log'
import { fieldId, validateRoute } from '../lib/points'
import type { ValidationError } from '../lib/points'
import { parseRoute } from '../lib/routeJson'
import { isForbidden } from '../lib/teacherApi'
import { useMediaQuery } from '../lib/useMediaQuery'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type LoadState = 'loading' | 'ready' | 'denied' | 'error'

export default function EditorPage() {
  const auth = useAuth()
  const { id } = useParams()

  if (auth.loading) return <PageSkeleton label="Sprawdzam logowanie…" />

  if (!auth.user) {
    return (
      <main className="play">
        <h1>Edytor tras</h1>
        <section className="card">
          <p>
            Aby tworzyć trasy i prowadzić gry, zaloguj się na konto nauczyciela. Uczniowie grają
            bez logowania.
          </p>
          <Link className="big" to="/konto">
            Zaloguj się lub załóż konto
          </Link>
        </section>
      </main>
    )
  }

  return <Editor key={id ?? 'new'} uid={auth.user.id} />
}

function Editor({ uid }: { uid: string }) {
  const { id: editParam } = useParams()
  const navigate = useNavigate()
  const isMobile = useMediaQuery('(max-width: 800px)')

  const editing = editParam !== undefined
  const validId = editing && UUID.test(editParam)

  const [templateId, setTemplateId] = useState<string | null>(validId ? editParam : null)
  const [loadState, setLoadState] = useState<LoadState>(
    editing ? (validId ? 'loading' : 'denied') : 'ready'
  )
  const [saved, setSaved] = useState(false)
  const [baseline, setBaseline] = useState(EMPTY_FINGERPRINT)
  const [attempted, setAttempted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [launching, setLaunching] = useState(false)

  const ed = useEditorPoints()
  const { title, points, allowManual, replace } = ed
  const data = { title, points, allowManual }
  const dirty = fingerprint(data) !== baseline

  const draft = useEditorDraft({ uid, editing, templateId, data, dirty, saved })
  const { offerAfterLoad } = draft
  useLeaveGuard({ dirty, offer: draft.offer, storageKey: draft.storageKey, data })
  const requestFocus = usePendingFocus()

  // Błędy liczą się na bieżąco, ale dopiero po pierwszej próbie zapisu
  const errors = useMemo<ValidationError[]>(
    () => (attempted ? validateRoute(title, points) : []),
    [attempted, title, points]
  )
  const selectedErrors =
    ed.selected !== null ? errors.filter((e) => e.point === ed.selected) : []

  // Wczytanie trasy do edycji
  useEffect(() => {
    if (!validId || !editParam) return
    let cancelled = false
    getTemplate(editParam)
      .then((r) => {
        if (cancelled) return
        const loaded = { title: r.title, points: r.points, allowManual: r.allowManual }
        const base = fingerprint(loaded)
        replace(loaded)
        setBaseline(base)
        offerAfterLoad(draftKey(uid, editParam), base)
        setLoadState('ready')
      })
      .catch((e) => {
        if (cancelled) return
        logError('pages/EditorPage', e)
        setLoadState(isForbidden(e) ? 'denied' : 'error')
      })
    return () => {
      cancelled = true
    }
  }, [validId, uid, editParam, replace, offerAfterLoad])

  const goToError = (err: ValidationError) => {
    if (err.point !== null) {
      ed.setSelected(err.point)
      ed.setSheetOpen(true)
    }
    requestFocus(fieldId(err.point, err.field, err.option))
  }

  const restoreDraft = () => {
    const d = draft.accept()
    if (!d) return
    ed.replace({ title: d.title, points: d.points, allowManual: d.allowManual })
    setAttempted(false)
  }

  const startNew = () => {
    if (editing) {
      navigate('/edytor')
      return
    }
    ed.replace({ title: '', points: [], allowManual: false })
    setTemplateId(null)
    setSaved(false)
    setAttempted(false)
    setBaseline(EMPTY_FINGERPRINT)
  }

  // Zapis nie jest blokowany przyciskiem: błędne dane dają listę błędów i fokus na pierwszym polu
  const save = async () => {
    const found = validateRoute(title, points)
    const [first] = found
    if (first) {
      setAttempted(true)
      ed.setError(null)
      goToError(first)
      return
    }
    try {
      ed.setError(null)
      setSaving(true)
      const id = await saveTemplate(templateId, title, points, allowManual)
      draft.clear() // klucz sprzed zapisu: dla nowej trasy to szkic "new"
      setTemplateId(id)
      setBaseline(fingerprint(data))
      setAttempted(false)
      setSaved(true)
    } catch (e) {
      logError('pages/EditorPage', e)
      ed.setError(accountErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const launch = async () => {
    if (!templateId) return
    setLaunching(true)
    ed.setError(null)
    try {
      const code = await launchGame(templateId)
      navigate(`/nauczyciel/${code}#konto`)
    } catch (e) {
      logError('pages/EditorPage', e)
      ed.setError(accountErrorMessage(e))
      setLaunching(false)
    }
  }

  const onExport = () => downloadRouteJson(title, points)

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const route = parseRoute(await file.text())
      ed.replace({ title: route.title, points: route.points })
      setSaved(false)
      setAttempted(false)
    } catch (err) {
      ed.setError(err instanceof Error ? err.message : 'Nie udało się wczytać pliku.')
    }
    e.target.value = ''
  }

  // ---- Wczytywanie edycji ----
  if (editing && loadState === 'loading') return <PageSkeleton label="Wczytuję trasę do edycji…" />
  if (editing && (loadState === 'denied' || loadState === 'error')) {
    return <EditorLoadFailure kind={loadState} />
  }

  // ---- Po zapisie ----
  if (saved) {
    return (
      <SavedScreen
        title={title}
        error={ed.error}
        launching={launching}
        onLaunch={() => void launch()}
        onContinue={() => setSaved(false)}
        onExport={onExport}
        onNew={startNew}
      />
    )
  }

  const saveLabel = saving
    ? 'Zapisuję…'
    : templateId
      ? `Zapisz zmiany (${points.length} pkt)`
      : `Zapisz trasę (${points.length} pkt)`

  const view = {
    ed,
    templateId,
    errors,
    selectedErrors,
    saving,
    saveLabel,
    banner: draft.offer ? (
      <DraftBanner offer={draft.offer} onRestore={restoreDraft} onDiscard={draft.discard} />
    ) : null,
    map: <EditorMap ed={ed} compact={isMobile} />,
    onSave: () => void save(),
    onExport,
    onImport,
    onGoToError: goToError,
  }

  return isMobile ? <EditorMobile {...view} /> : <EditorDesktop {...view} />
}