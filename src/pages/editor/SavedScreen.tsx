import { Link } from 'react-router-dom'

interface Props {
  title: string
  error: string | null
  launching: boolean
  onLaunch: () => void
  onContinue: () => void
  onExport: () => void
  onNew: () => void
}

export default function SavedScreen({
  title,
  error,
  launching,
  onLaunch,
  onContinue,
  onExport,
  onNew,
}: Props) {
  return (
    <main className="editor">
      <h1>{title.trim()}</h1>
      <section className="card share" aria-label="Trasa zapisana">
        <h2>Trasa zapisana</h2>
        <p role="status">
          Trasa jest w zakładce „Moje trasy”. Gdy będziesz gotów zagrać z klasą, uruchom grę:
          dostaniesz kod i kod QR dla uczniów. Zmiany trasy nie wpływają na gry, które już
          uruchomiłeś.
        </p>
        {error && (
          <p role="alert" className="bad">
            {error}
          </p>
        )}
        <button type="button" className="big" disabled={launching} onClick={onLaunch}>
          {launching ? 'Uruchamiam…' : 'Uruchom grę'}
        </button>
        <div className="share-actions">
          <Link className="btn-link" to="/konto">
            Moje trasy
          </Link>
          <button type="button" onClick={onContinue}>
            Edytuj dalej
          </button>
          <button type="button" onClick={onExport}>
            Eksport JSON (kopia)
          </button>
          <button type="button" onClick={onNew}>
            Nowa trasa
          </button>
        </div>
      </section>
    </main>
  )
}