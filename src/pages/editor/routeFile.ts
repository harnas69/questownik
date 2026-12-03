import { exportRoute } from '../../lib/routeJson'
import type { DraftPoint } from '../../types/route'

export function routeFileName(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${slug || 'trasa'}.json`
}

export function downloadRouteJson(title: string, points: DraftPoint[]) {
  const blob = new Blob([exportRoute({ title, points })], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = routeFileName(title)
  a.click()
  URL.revokeObjectURL(url)
}