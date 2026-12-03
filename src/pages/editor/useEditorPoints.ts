import { useCallback, useEffect, useRef, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { useConfirm } from '../../lib/confirm'
import { moveItem, newPoint } from '../../lib/points'
import type { DraftPoint } from '../../types/route'

// Stan edytowanej trasy i operacje na punktach (bez zapisu na serwer)
export function useEditorPoints() {
  const askConfirm = useConfirm()

  const [title, setTitle] = useState('')
  const [points, setPoints] = useState<DraftPoint[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [allowManual, setAllowManual] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  const mapRef = useRef<LeafletMap | null>(null)
  const countRef = useRef(0)

  useEffect(() => {
    countRef.current = points.length
  }, [points.length])

  // Podmienia całą trasę (wczytanie, przywrócenie szkicu, import, nowa trasa)
  const replace = useCallback(
    (d: { title: string; points: DraftPoint[]; allowManual?: boolean }) => {
      setTitle(d.title)
      setPoints(d.points)
      if (d.allowManual !== undefined) setAllowManual(d.allowManual)
      setSelected(d.points.length > 0 ? 0 : null)
      setSheetOpen(false)
      setError(null)
    },
    []
  )

  const changeTitle = (value: string) => {
    setTitle(value)
    setError(null)
  }

  const add = (lat: number, lng: number) => {
    setPoints((prev) => [...prev, newPoint(lat, lng)])
    setSelected(countRef.current)
    countRef.current += 1
    setSheetOpen(false)
  }

  const addAtCenter = () => {
    const c = mapRef.current?.getCenter()
    if (c) add(c.lat, c.lng)
  }

  const addHere = () => {
    if (!navigator.geolocation) {
      setError('Ta przeglądarka nie obsługuje geolokalizacji.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false)
        setError(null)
        const { latitude, longitude } = p.coords
        add(latitude, longitude)
        const map = mapRef.current
        if (map) map.setView([latitude, longitude], Math.max(map.getZoom(), 17))
      },
      () => {
        setLocating(false)
        setError('Nie udało się ustalić lokalizacji. Zezwól na dostęp do lokalizacji i spróbuj ponownie.')
      },
      { enableHighAccuracy: true, timeout: 15000 }
    )
  }

  const patchPoint = (i: number, patch: Partial<DraftPoint>) => {
    setError(null)
    setPoints((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  }

  const moveSelectedToCenter = () => {
    const c = mapRef.current?.getCenter()
    if (c && selected !== null) patchPoint(selected, { lat: c.lat, lng: c.lng })
  }

  const move = (i: number, to: number) => {
    setPoints((prev) => moveItem(prev, i, to))
    setSelected(to)
  }

  const remove = async (i: number) => {
    const ok = await askConfirm({
      title: `Usunąć punkt ${i + 1}?`,
      message: 'Treść zadania tego punktu zostanie utracona.',
      confirmLabel: 'Usuń punkt',
      danger: true,
    })
    if (!ok) return
    setPoints((prev) => prev.filter((_, j) => j !== i))
    setSelected(null)
    setSheetOpen(false)
  }

  const selectFromList = (i: number) => {
    setSelected(i)
    setSheetOpen(true)
  }

  const selectFromMap = (i: number) => {
    setSelected(i)
    setSheetOpen(false)
  }

  return {
    title,
    points,
    selected,
    allowManual,
    sheetOpen,
    error,
    locating,
    mapRef,
    setSelected,
    setSheetOpen,
    setAllowManual,
    setError,
    replace,
    changeTitle,
    add,
    addAtCenter,
    addHere,
    patchPoint,
    moveSelectedToCenter,
    move,
    remove,
    selectFromList,
    selectFromMap,
  }
}

export type EditorPoints = ReturnType<typeof useEditorPoints>