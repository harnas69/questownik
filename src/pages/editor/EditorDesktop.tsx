import { Link } from 'react-router-dom'
import ErrorSummary from '../../components/ErrorSummary'
import FieldError from '../../components/FieldError'
import PointForm from '../../components/PointForm'
import PointList from '../../components/PointList'
import { errorId } from '../../lib/points'
import { titleAria } from './fieldAria'
import type { EditorViewProps } from './viewTypes'

// Komputer: mapa po lewej, lista i formularz punktu po prawej
export default function EditorDesktop({
  ed,
  templateId,
  errors,
  selectedErrors,
  saving,
  saveLabel,
  banner,
  map,
  onSave,
  onExport,
  onImport,
  onGoToError,
}: EditorViewProps) {
  const { title, points, selected, allowManual, error, locating } = ed
  const titleError = errors.find((e) => e.field === 'title')

  return (
    <main className="editor">
      <h1>{templateId ? 'Edycja trasy' : 'Nowa trasa'}</h1>
      {templateId && (
        <p className="note">
          Zapisanie zmian nadpisze trasę. Gry już uruchomione z tej trasy zostają bez zmian.{' '}
          <Link to="/konto">Wróć do moich tras</Link>
        </p>
      )}

      {banner}

      <div className="row">
        <input
          id="route-title"
          aria-label="Tytuł trasy"
          placeholder="Tytuł trasy"
          value={title}
          onChange={(e) => ed.changeTitle(e.target.value)}
          {...titleAria(titleError)}
        />
        <button onClick={onSave} disabled={saving}>
          {saveLabel}
        </button>
        <button onClick={onExport} disabled={!title.trim() || points.length === 0}>
          Eksport JSON
        </button>
        <label className="file">
          Import JSON
          <input type="file" accept="application/json,.json" onChange={onImport} />
        </label>
      </div>
      <FieldError id={errorId(null, 'title')} text={titleError?.text} />

      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={allowManual}
            onChange={(e) => ed.setAllowManual(e.target.checked)}
          />{' '}
          Tryb awaryjny: pozwól potwierdzić dojście przyciskiem przy słabym GPS
        </label>
      </div>

      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <ErrorSummary errors={errors} onGo={onGoToError} />

      <div className="toolbar" role="group" aria-label="Dodawanie i przesuwanie punktów">
        <button type="button" id="add-point-btn" onClick={ed.addAtCenter}>
          Dodaj punkt na środku mapy
        </button>
        <button type="button" onClick={ed.addHere} disabled={locating}>
          {locating ? 'Szukam lokalizacji…' : 'Dodaj punkt w mojej lokalizacji'}
        </button>
        <button type="button" onClick={ed.moveSelectedToCenter} disabled={selected === null}>
          Przesuń wybrany punkt na środek mapy
        </button>
      </div>
      <p className="note">
        Wskazówka: mapę przesuwasz strzałkami, a zbliżenie zmieniasz klawiszami + i −. Punkt
        możesz też dodać kliknięciem w mapę albo przeciągnąć marker.
      </p>

      <div className="layout">
        {map}
        <aside>
          <PointList points={points} selected={selected} onSelect={ed.selectFromList} />
          {selected !== null && points[selected] ? (
            <PointForm
              key={selected}
              point={points[selected]}
              index={selected}
              total={points.length}
              errors={selectedErrors}
              onChange={(patch) => ed.patchPoint(selected, patch)}
              onMoveUp={() => ed.move(selected, selected - 1)}
              onMoveDown={() => ed.move(selected, selected + 1)}
              onDelete={() => void ed.remove(selected)}
            />
          ) : (
            points.length > 0 && (
              <p className="note">Wybierz punkt z listy lub z mapy, aby go edytować.</p>
            )
          )}
        </aside>
      </div>
    </main>
  )
}