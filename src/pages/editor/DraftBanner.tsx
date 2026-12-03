import { plural } from '../../lib/plural'
import type { Draft } from '../../lib/draft'

function formatWhen(ts: number): string {
  return new Date(ts).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })
}

interface Props {
  offer: Draft
  onRestore: () => void
  onDiscard: () => void
}

export default function DraftBanner({ offer, onRestore, onDiscard }: Props) {
  const n = offer.points.length
  return (
    <div className="banner warn draft-banner" role="region" aria-label="Niezapisany szkic">
      <p>
        Znaleziono niezapisany szkic z {formatWhen(offer.savedAt)} ({n}{' '}
        {plural(n, 'punkt', 'punkty', 'punktów')}). Chcesz go przywrócić?
      </p>
      <div className="row">
        <button type="button" className="primary" onClick={onRestore}>
          Przywróć szkic
        </button>
        <button type="button" onClick={onDiscard}>
          Odrzuć szkic
        </button>
      </div>
    </div>
  )
}