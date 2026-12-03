import MapView from '../../components/MapView'
import PlaceSearch from '../../components/PlaceSearch'
import type { EditorPoints } from './useEditorPoints'

interface Props {
  ed: EditorPoints
  compact: boolean
}

export default function EditorMap({ ed, compact }: Props) {
  const showOnMap = (lat: number, lng: number) => {
    const map = ed.mapRef.current
    if (map) map.setView([lat, lng], Math.max(map.getZoom(), 17))
  }

  const addFromSearch = (lat: number, lng: number) => {
    ed.add(lat, lng)
    showOnMap(lat, lng)
  }

  // Widoczny fragment mapy to podpowiedź dla wyszukiwarki (wyniki stąd są wyżej)
  const searchBias = () => {
    const b = ed.mapRef.current?.getBounds()
    return b
      ? { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() }
      : undefined
  }

  return (
    <div className="map-col">
      <PlaceSearch
        compact={compact}
        getBias={searchBias}
        onShow={showOnMap}
        onAdd={addFromSearch}
      />
      <div className="map-holder">
        <MapView
          points={ed.points}
          selected={ed.selected}
          mapRef={ed.mapRef}
          onAdd={ed.add}
          clickToAdd={!compact}
          onSelect={ed.selectFromMap}
          onMove={(i, lat, lng) => ed.patchPoint(i, { lat, lng })}
        />
        <div className="crosshair" aria-hidden="true" />
      </div>
    </div>
  )
}