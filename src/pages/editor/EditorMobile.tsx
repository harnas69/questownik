import { Link } from 'react-router-dom'
import ErrorSummary from '../../components/ErrorSummary'
import FieldError from '../../components/FieldError'
import PointList from '../../components/PointList'
import PointSheet from '../../components/PointSheet'
import { errorId } from '../../lib/points'
import { titleAria } from './fieldAria'
import type { EditorViewProps } from './viewTypes'

// Telefon: mapa, lista punktów w pasku i dolny panel z zapisem
export default function EditorMobile({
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
  const { title, points, selected, allowManual, error, locating, sheetOpen } = ed
  const titleError = errors.find((e) => e.field === 'title')

  return (
    <main className="editor with-dock">
      <h1>{templateId ? 'Edycja trasy' : 'Nowa trasa'}</h1>
      {templateId && (
        <p className="note">
          Zapisanie nadpisze trasę. Gry już uruchomione zostają bez zmian.{' '}
          <Link to="/konto">Moje trasy</Link>
        </p>
      )}

      {banner}

      <div className="field">
        <input
          id="route-title"
          className="answer"
          aria-label="Tytuł trasy"
          placeholder="Tytuł trasy"
          value={title}
          onChange={(e) => ed.changeTitle(e.target.value)}
          {...titleAria(titleError)}
        />
        <FieldError id={errorId(null, 'title')} text={titleError?.text} />
      </div>

      <details className="card more-options">
        <summary>Więcej opcji</summary>
        <label>
          <input
            type="checkbox"
            checked={allowManual}
            onChange={(e) => ed.setAllowManual(e.target.checked)}
          />
          <span>Tryb awaryjny: przycisk „Jestem na miejscu” przy słabym GPS</span>
        </label>
        <div className="row">
          <button type="button" onClick={onExport} disabled={!title.trim() || points.length === 0}>
            Eksport JSON
          </button>
          <label className="file">
            Import JSON
            <input type="file" accept="application/json,.json" onChange={onImport} />
          </label>
        </div>
      </details>

      {map}

      <div className="toolbar-m" role="group" aria-label="Dodawanie i przesuwanie punktów">
        <button
          type="button"
          id="add-point-btn"
          className="big"
          onClick={ed.addAtCenter}
          aria-label="Dodaj punkt na środku mapy"
        >
          Dodaj punkt
        </button>
        <button
          type="button"
          onClick={ed.addHere}
          disabled={locating}
          aria-label="Dodaj punkt w mojej lokalizacji"
        >
          {locating ? 'Szukam…' : 'Moja lokalizacja'}
        </button>
        <button
          type="button"
          onClick={ed.moveSelectedToCenter}
          disabled={selected === null}
          aria-label="Przesuń wybrany punkt na środek mapy"
        >
          Przesuń do celownika
        </button>
      </div>

      {points.length === 0 ? (
        <p className="note">
          Przesuń mapę tak, aby celownik wskazywał miejsce, i dotknij „Dodaj punkt”.
        </p>
      ) : (
        <PointList points={points} selected={selected} onSelect={ed.selectFromList} />
      )}

      <div className="dock">
        {selected !== null && points[selected] && (
          <PointSheet
            point={points[selected]}
            index={selected}
            total={points.length}
            errors={selectedErrors}
            open={sheetOpen}
            onToggle={() => ed.setSheetOpen(!sheetOpen)}
            onChange={(patch) => ed.patchPoint(selected, patch)}
            onMoveUp={() => ed.move(selected, selected - 1)}
            onMoveDown={() => ed.move(selected, selected + 1)}
            onDelete={() => void ed.remove(selected)}
          />
        )}
        <div className="dock-save">
          {error && (
            <p role="alert" className="bad">
              {error}
            </p>
          )}
          <ErrorSummary errors={errors} onGo={onGoToError} compact />
          <button type="button" className="big" disabled={saving} onClick={onSave}>
            {saveLabel}
          </button>
        </div>
      </div>
    </main>
  )
}