import { Link } from 'react-router-dom'

export default function EditorLoadFailure({ kind }: { kind: 'denied' | 'error' }) {
  return (
    <main className="play">
      <h1>Edycja trasy</h1>
      {kind === 'denied' ? (
        <>
          <p role="alert" className="bad">
            Nie masz dostępu do tej trasy albo ona nie istnieje. Wybierz ją z listy na swoim koncie.
          </p>
          <Link className="btn-link" to="/konto">
            Moje trasy
          </Link>
        </>
      ) : (
        <p role="alert" className="bad">
          Nie udało się wczytać trasy. Sprawdź internet i odśwież stronę.
        </p>
      )}
    </main>
  )
}